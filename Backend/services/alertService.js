const expressionEval = require('expression-eval');
const AlertRepository = require('../repositories/AlertRepository');
const db = require('../db/db');
const { getRedisClient } = require('../db/redisClient');
const emailService = require('./emailService');
const wsServer = require('../connections/wsServer');
const UserRepository = require('../repositories/UserRepository');
const { buildEvalContext, rewriteExpression } = require('../utils/miscellaneous/dataConverter');

class AlertService {
    constructor() {
        this.repository = new AlertRepository(db);
        this.userRepository = new UserRepository(db);
        this.lastState = new Map(); // ruleId -> boolean (was condition met last time?)
        this.activeRules = [];
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        try {
            await this.refreshRules();

            // Subscribe to Redis to check alerts on tag change
            const redis = await getRedisClient();
            this.subscriber = redis.duplicate();
            await this.subscriber.connect();

            // pSubscribe to all tag channels (they are published by name)
            await this.subscriber.pSubscribe('*', async (message, channel) => {
                await this.checkSpecificAlerts(channel, message);
            });

            this.isInitialized = true;
            console.log("[AlertService] Initialized with rules and Redis subscription");
        } catch (error) {
            console.error("[AlertService] Init error:", error.message);
        }
    }

    async stop() {
        if (this.subscriber) {
            await this.subscriber.disconnect();
            this.subscriber = null;
            this.isInitialized = false;
            console.log("[AlertService] Stopped and disconnected");
        }
    }

    async refreshRules() {
        try {
            this.activeRules = await this.repository.getAllActiveRules();
            console.log(`[AlertService] Rules refreshed. Active count: ${this.activeRules.length}`);
        } catch (error) {
            console.error("[AlertService] refreshRules error:", error.message);
        }
    }

    async createAlert(userId, name, condition, notifyEmail, insertedBy) {
        const id = await this.repository.saveAlertRule(userId, name, condition, notifyEmail, insertedBy);
        await this.refreshRules();
        return id;
    }

    async getUserAlerts(userId) {
        return await this.repository.getUserAlertRules(userId);
    }

    async updateAlert(id, updates) {
        const result = await this.repository.updateAlertRule(id, updates);
        await this.refreshRules();
        return result;
    }

    async checkSpecificAlerts(changedTag, newValue) {
        try {
            if (!this.activeRules.length) return;

            // Get all tags to have a full context for evaluation
            // To be more efficient, we could cache tag values too, 
            // but let's stick to the prompt's request for now.
            const redis = await getRedisClient();
            const allTags = await redis.hGetAll("tags");

            for (const rule of this.activeRules) {
                const { is_active, notify_email } = rule;
                if (!is_active && !notify_email) continue;

                // Only evaluate if the rule depends on this tag, or just evaluate all active rules
                // Parsing the expression to find dependencies is complex, so we'll evaluate all for now
                // whenever ANY tag changes, as requested.
                await this.evaluateRule(rule, allTags);
            }
        } catch (error) {
            console.error("[AlertService] checkSpecificAlerts error:", error.message);
        }
    }

    async checkAllAlerts() {
        // This is now redundant but kept for compatibility if needed elsewhere
        try {
            if (!this.activeRules.length) return;
            const redis = await getRedisClient();
            const allTags = await redis.hGetAll("tags");
            for (const rule of this.activeRules) {
                await this.evaluateRule(rule, allTags);
            }
        } catch (error) {
            console.error("[AlertService] checkAllAlerts error:", error.message);
        }
    }

    async evaluateRule(rule, tagValues) {
        try {
            // Prepare context for expression evaluation
            // Convert tag values to numbers if possible
            const context = {};
            for (const [tag, val] of Object.entries(tagValues)) {
                const num = parseFloat(val);
                context[tag] = isNaN(num) ? val : num;
            }

            const rewritten = rewriteExpression(rule.condition_expression);

            const ast = expressionEval.parse(rewritten);

            const evalContext = buildEvalContext(context);

            const isMet = expressionEval.eval(ast, evalContext);

            // Get previous state
            const wasMetBefore = this.lastState.get(rule.id) || false;

            // Update current state
            this.lastState.set(rule.id, isMet);

            // Only alert if condition is NEWLY met (transition from false to true)
            if (isMet && !wasMetBefore) {
                console.log(`[AlertService] Rule "${rule.name}" MET for user ${rule.user_id}`);

                const timestamp = new Date().toLocaleString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                });

                rule.is_active && wsServer.sendToUser(rule.user_id, {
                    type: 'ALERT',
                    title: 'Alert Triggered',
                    message: `Your rule "${rule.name}" condition (${rule.condition_expression}) was met on ${timestamp}.`,
                    ruleId: rule.id
                });

                // 2. Notify via Email if enabled
                if (rule.notify_email) {
                    const user = await this.userRepository.findById(rule.user_id);
                    if (user && user.email) {
                        const subject = `[DevicePulse AI] Alert Triggered: ${rule.name}`;
                        const text = `The alert rule "${rule.name}" met its condition: ${rule.condition_expression}\nCurrent values: ${JSON.stringify(context)}`;
                        emailService.sendAlertEmail(user.email, subject, text).catch(e => console.error("[AlertService] Email failed:", e.message));
                    }
                }
            }
        } catch (err) {
            // Likely a parsing error if the expression references a missing tag
            // console.warn(`[AlertService] Failed to evaluate rule ${rule.id}:`, err.message);
        }
    }

    async deleteAlert(id) {
        const success = await this.repository.deleteRule(id);
        if (success) await this.refreshRules();
        return success;
    }

    async getAlertById(id) {
        return await this.repository.getAlertById(id);
    }
}

module.exports = new AlertService();

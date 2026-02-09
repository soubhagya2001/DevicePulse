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
    }

    async createAlert(userId, name, condition, notifyEmail, insertedBy) {
        return await this.repository.saveAlertRule(userId, name, condition, notifyEmail, insertedBy);
    }

    async getUserAlerts(userId) {
        return await this.repository.getUserAlertRules(userId);
    }

    async updateAlert(id, updates) {
        return await this.repository.updateAlertRule(id, updates);
    }

    async checkAllAlerts() {
        try {
            const rules = await this.repository.getAllActiveRules();
            if (!rules.length) return;

            const redis = await getRedisClient();
            const allTags = await redis.hGetAll("tags");

            for (const rule of rules) {
                // console.log(rule);
                const { is_active, notify_email } = rule;
                if (!is_active && !notify_email) continue;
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

            // Only alert if condition is NEWLY met (transition from false to true)
            // This means it will alert every time the condition becomes true after being false
            if (isMet) {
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
                        const subject = `[Ashley AI] Alert Triggered: ${rule.name}`;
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
        return await this.repository.deleteRule(id);
    }
}

module.exports = new AlertService();

function buildEvalContext(flatContext) {
    return {
        get: (key) => flatContext[key]
    };
}

function rewriteExpression(expr) {
    // matches things like plant1/line1/temperature
    const pathRegex = /\b[a-zA-Z_]\w*(?:\/[a-zA-Z_]\w*)+\b/g;

    return expr.replace(pathRegex, match => `get("${match}")`);
}


module.exports = {
    buildEvalContext,
    rewriteExpression
}

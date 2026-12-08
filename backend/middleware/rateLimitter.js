const redis = require('./../config/redis');


const rateLimiter = async (req, res, next) => {
    try {
        const RATE_LIMIT = req.apiKey.RATE_LIMIT;
        const WINDOW_SECONDS = req.apiKey.WINDOW_SECONDS;
        const key = `ratelimit:${req.apiKey.id}`;
        const result =await redis.eval(
            `
            local count = redis.call("INCR", KEYS[1])

            if count == 1 then
                redis.call("EXPIRE", KEYS[1], ARGV[1])
            end

            local ttl = redis.call("TTL", KEYS[1])

            return {count,ttl}
            `,
            1,
            key,
            WINDOW_SECONDS
        );
        const requestCount = Number(result[0]);
        const remainingTime = Number(result[1]);
        res.setHeader("X-RateLimit-Limit", RATE_LIMIT);
        res.setHeader("X-RateLimit-Remaining", Math.max(0,RATE_LIMIT - requestCount));
        if (requestCount > RATE_LIMIT) {
            res.setHeader("Retry-After", remainingTime);
            return res.status(429).json({
                success: false,
                message: "Too many requests.Please try again"
            });
        }
        next();
    } catch (error) {
        next(error);
    }
}

module.exports = rateLimiter;
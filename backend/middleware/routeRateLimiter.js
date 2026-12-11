const RouteLimit = require('./../models/routeLimit');
const redis = require('./../config/redis');
const routeRateLimiter = async (req, res, next) => {
    try {
        const id = req.apiKey.id;
        const routeLimits = await RouteLimit.find({ apiKey: id });
        const matchedRoute = routeLimits.find((route) => {
            const methodMatches =
                route.method === req.method || route.method === '*';

            const pathMatches =
                req.path === route.pathPrefix ||
                req.path.startsWith(route.pathPrefix + '/');

            return methodMatches && pathMatches;
        });
        if (!matchedRoute) {
            return next();
        }
        const key = `rateLimit:route:${req.apiKey.id}:${matchedRoute._id}`;
        const result = await redis.eval(
            `
            local count = redis.call('INCR',KEYS[1])

            if count  == 1 then
                redis.call('EXPIRE',KEYS[1],ARGV[1])
            end
            local ttl  = redis.call('TTL',KEYS[1])
            return {count,ttl}
            `,
            1,
            key,
            matchedRoute.windowSeconds
        );
        const [count,ttl] = result;
        const remaining = Math.max(0,matchedRoute.rateLimit -count);
        res.setHeader('X-RateLimit-Limit',matchedRoute.rateLimit);
        res.setHeader('X-RateLimit-Remaining',remaining);
        if(count>matchedRoute.rateLimit){
            res.setHeader('Retry-After',ttl);
            return res.status(429).json({
                success:false,
                message:'Route rate limit exceeded'
            });
        }
        return next();

    } catch (err) {
        next(err);
    }
};

module.exports = routeRateLimiter;
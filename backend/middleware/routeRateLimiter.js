const RouteLimit = require('./../models/routeLimit');
const redis = require('./../config/redis');

const routeRateLimiter = async (req, res, next) => {
    try {
        const id = req.apiKey.id;

        // 1. Check Redis cache
        const key = `routeLimits:${id}`;
        const cachedData = await redis.get(key);

        let routeLimits;

        // 2. Cache hit
        if (cachedData) {
            routeLimits = JSON.parse(cachedData);
            console.log("Route limits fetched from Redis");
        }

        // 3. Cache miss
        else {
            routeLimits = await RouteLimit.find({ apiKey: id }).lean();

            await redis.set(
                key,
                JSON.stringify(routeLimits),
                'EX',
                300
            );

            console.log("Route limits fetched from MongoDB");
        }

        // 4. Match the requested route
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

        // 5. Route-specific rate-limit counter
        const counterKey =
            `rateLimit:route:${id}:${matchedRoute._id}`;

        const result = await redis.eval(
            `
            local count = redis.call('INCR', KEYS[1])
            if count == 1 then
                redis.call('EXPIRE', KEYS[1], ARGV[1])
            end
            local ttl = redis.call('TTL', KEYS[1])
            return {count, ttl}
            `,
            1,
            counterKey,
            matchedRoute.windowSeconds
        );

        const [count, ttl] = result;

        const remaining = Math.max(
            0,
            matchedRoute.rateLimit - count
        );

        res.setHeader('X-RateLimit-Limit', matchedRoute.rateLimit);
        res.setHeader('X-RateLimit-Remaining', remaining);

        if (count > matchedRoute.rateLimit) {
            res.setHeader('Retry-After', ttl);

            return res.status(429).json({
                success: false,
                message: 'Route rate limit exceeded'
            });
        }

        return next();

    } catch (err) {
        next(err);
    }
};

module.exports = routeRateLimiter;
const RouterLimit = require('./../models/routeLimit');
const ApiKey = require('./../models/apiKeys');
const redis = require('./../config/redis');
exports.createRouteLimit = async (req, res) => {
    try {
        const { apiKey, method, pathPrefix, rateLimit, windowSeconds } = req.body;

        const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "*"];
        const normalizedMethod = method?.toUpperCase();

        if (!methods.includes(normalizedMethod)) {
            return res.status(400).json({
                success: false,
                message: "Provide valid HTTP method"
            });
        }

        if (typeof pathPrefix !== 'string' || !pathPrefix.trim()) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid pathPrefix"
            });
        }

        if (
            !Number.isInteger(rateLimit) || rateLimit < 1 ||
            !Number.isInteger(windowSeconds) || windowSeconds < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide positive integers for rateLimit and windowSeconds"
            });
        }

        const freshApi = await ApiKey.findById(apiKey);

        if (!freshApi) {
            return res.status(404).json({
                success: false,
                message: "API key not found"
            });
        }

        const newRouteLimit = await RouterLimit.create({
            apiKey,
            method: normalizedMethod,
            pathPrefix: pathPrefix.trim(),
            rateLimit,
            windowSeconds
        });

        const key = `routeLimits:${apiKey}`;

        try {
            await redis.del(key);
        } catch (redisError) {
            console.error("Cache invalidation failed:", redisError);

            return res.status(201).json({
                success: true,
                message: "Route limit created, but cache invalidation failed. Retry cache invalidation.",
                data: newRouteLimit,
                cacheInvalidationFailed: true
            });
        }

        return res.status(201).json({
            success: true,
            message: "Route limit created successfully",
            data: newRouteLimit
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

exports.getRouteLimits = async (req, res) => {
    try {
        const { id } = req.params;
        if(!id){
            return res.status(400).json({
                success:'false',
                message:'Please provide the id.'
            })
        }
        const data = await RouterLimit.find({ apiKey: id });
        if (!data) {
            return res.status(400).json({
                success: 'false',
                message: 'No data found'
            })
        }
        res.status(200).json({
            status: 'success',
            data
        });
    } catch (err) {
        return res.status(500).json({
            success: 'false',
            message: 'Internal error 500'
        })
    }
}

exports.updateRouteLimit = async (req, res) => {
    try {
        const { routeLimitId } = req.params;

        const data = await RouterLimit.findById(routeLimitId);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Route limit not found"
            });
        }

        const updates = {};
        const { method, pathPrefix, rateLimit, windowSeconds } = req.body;

        const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "*"];

        if (method !== undefined) {
            const normalizedMethod = method.toUpperCase();

            if (!methods.includes(normalizedMethod)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid HTTP method"
                });
            }

            updates.method = normalizedMethod;
        }

        if (pathPrefix !== undefined) {
            if (typeof pathPrefix !== 'string' || !pathPrefix.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid pathPrefix"
                });
            }

            updates.pathPrefix = pathPrefix.trim();
        }

        if (rateLimit !== undefined) {
            if (!Number.isInteger(rateLimit) || rateLimit < 1) {
                return res.status(400).json({
                    success: false,
                    message: "rateLimit must be a positive integer"
                });
            }

            updates.rateLimit = rateLimit;
        }

        if (windowSeconds !== undefined) {
            if (!Number.isInteger(windowSeconds) || windowSeconds < 1) {
                return res.status(400).json({
                    success: false,
                    message: "windowSeconds must be a positive integer"
                });
            }

            updates.windowSeconds = windowSeconds;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid updates provided"
            });
        }

        Object.assign(data, updates);
        await data.save();

        const key = `routeLimits:${data.apiKey}`;

        try {
            await redis.del(key);
        } catch (redisError) {
            console.error("Cache invalidation failed:", redisError);

            return res.status(200).json({
                success: true,
                message: "Route limit updated, but cache invalidation failed.",
                data,
                cacheInvalidationFailed: true
            });
        }

        return res.status(200).json({
            success: true,
            message: "Route limit updated successfully",
            data
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
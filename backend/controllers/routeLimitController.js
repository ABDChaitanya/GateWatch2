const RouterLimit = require('./../models/routeLimit');
const ApiKey = require('./../models/apiKeys');

exports.createRouteLimit = async (req, res) => {
    try {
        const { apiKey, method, pathPrefix, rateLimit, windowSeconds } = req.body;
        const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "*"];
        const normalizedmethodname = method?.toUpperCase();
        if (methods.indexOf(normalizedmethodname) === -1) {
            return res.status(400).json({
                success: false,
                message: "Provide valid http method"
            })
        }
        if (typeof pathPrefix !== 'string' || !pathPrefix.trim()) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid pathPrefix"
            })
        }
        if (!Number.isInteger(rateLimit) || rateLimit < 1 || !Number.isInteger(windowSeconds) || windowSeconds < 1) {
            return res.status(400).json({
                success: false,
                message: "Provide a positive number for rateLimit or windowSeconds"
            })
        }

        const freshApi = await ApiKey.findById(apiKey);
        if (!freshApi) {
            return res.status(404).json({
                success: false,
                message: "Api request is failed"
            })
        }
        const newRouteLimit = new RouterLimit({
            apiKey,
            method: normalizedmethodname,
            pathPrefix: pathPrefix.trim(),
            rateLimit,
            windowSeconds
        });
        await newRouteLimit.save();
        return res.status(201).json({
            status: 'success',
            message: "Successfuly routeLimit created"
        })
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Internal error occured"
        })
    }
}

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
        if (!routeLimitId) {
            return res.status(400).json({
                success: 'false',
                message: 'Please provide the apiKeyId'
            });
        }
        const data = await RouterLimit.findById(routeLimitId);
        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Route limit not found"
            });
        }
        const updates = {};
        const { method, pathPrefix, rateLimit, windowSeconds } = req.body;
        if (method!==undefined) {
            updates.method = method;
        }
        if (pathPrefix!==undefined) {
            updates.pathPrefix = pathPrefix;
        }
        if (rateLimit!==undefined) {
            updates.rateLimit = rateLimit;
        }
        if (windowSeconds!==undefined){
            updates.windowSeconds = windowSeconds;
        }
        Object.assign(data, updates);
        await data.save();
        res.status(200).json({
            status: 'success',
            data
        })

    } catch (err) {
        return res.status(500).json({
            success: 'false',
            message: 'Internal error occured'
        })
    }
}

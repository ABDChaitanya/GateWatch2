const RouterLimit = require('./../models/routeLimit');
const ApiKey = require('./../models/apiKeys');

exports.createRouteLimit = async (req, res) => {
    try {
        console.log(req.body);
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
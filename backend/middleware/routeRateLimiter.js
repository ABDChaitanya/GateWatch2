const RouteLimit = require('./../models/routeLimit');

const routeRateLimiter = async (req, res, next) => {
    try {
        const id = req.apiKey.id;
        const routeLimit = await RouteLimit.findById(id);
        if (routeLimit.method !== req.body.method) {
            return res.status(400).json({
                success: 'false',
                message: 'You are not allowed to use that method'
            });
        }
        // if(routeLimit)
    } catch (err) {
        next(err);
    }
}
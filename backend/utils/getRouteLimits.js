const getRouteLimits = async function (apiKeyId) {
    if (!apiKeyId) {
        return [];
    }

    const key = `routeLimits:${apiKeyId}`;

    try {
        const data = await redis.get(key);
        if (data !== null) {
            return JSON.parse(data);
        }
    } catch (err) {
        console.error('Redis read error in getRouteLimits:', err);
    }

    const mongodbdata = await RouteLimit.find({ apiKey: req.apiKey.id }).lean();

    try {
        await redis.set(key, JSON.stringify(mongodbdata), 'EX', 300);
    } catch (err) {
        console.error('Redis write error in getRouteLimits:', err);
    }

    return mongodbdata;
};
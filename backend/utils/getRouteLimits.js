const redis = require('./../config/redis');
const RouteLimit = require('./../models/routeLimit');


const getRouteLimits = async function(apiKeyId){
    const key = `routeLimits:${apiKeyId}`;
    const data = await redis.get(key);
    if(data){
        return JSON.parse(data);
    }
    const mongodbdata = await RouteLimit.find({apiKey:apiKeyId}).lean();
    await redis.set(key,JSON.stringify(mongodbdata),'EX',300);
    return mongodbdata;
}   

module.exports = getRouteLimits;

require('dotenv').config();
const redis = require('./config/redis');
const mongoose = require('mongoose');
const getRouteLimits = require('./utils/getRouteLimits');


const test = async()=>{
    try{
        const apiKeyId = `6b11b61f26b79927fc55dc25`;
        const key = `rateLimit:${apiKeyId}`;
        await redis.del(key);
        console.log("First request:");
        const first = await getRouteLimits(apiKeyId);
        console.log(first);
        const second = await getRouteLimits(apiKeyId);
        console.log(second);
        console.log("Redis cached value.");
        console.log(await redis.get(key));
    }catch(err){
        console.log(err);
    }finally{
        await redis.quit();
    }
}

test();
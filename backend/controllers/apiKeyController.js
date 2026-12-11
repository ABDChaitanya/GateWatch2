const ApiKey = require('../models/apiKeys');
const { generateApiKey, hashApiKey } = require('../utils/apiKey');
const redis = require('./../config/redis');
exports.createApiKey = async (req, res) => {
    try {
        const { name, rateLimit = 100, windowSeconds = 60 } = req.body;
        if (!name || !Number.isInteger(rateLimit) ||
            rateLimit < 1 ||
            !Number.isInteger(windowSeconds) ||
            windowSeconds < 1) {
            return res.status(400).json({ success: false, message: 'Invalid name,rate limit,or window duration.' });
        }
        const { apiKey, hash } = generateApiKey();
        const newApiKey = new ApiKey({ name, keyHash: hash, rateLimit, windowSeconds });
        await newApiKey.save();
        res.status(201).json({
            success: true,
            message: 'API key created successfully',
            apiKey
        });
    } catch (error) {
        console.error('Error creating API key:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
};
exports.getApiKeys = async (req, res) => {
    try {
        const apiKeys = await ApiKey.find().select('-keyHash');
        res.status(200).json({
            success: true,
            data: apiKeys
        });
    } catch (error) {
        console.error('Error fetching API keys:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
}
exports.revokeApiKey = async (req, res) => {
    try {
        const { id } = req.params;
        const apiKey = await ApiKey.findById(id);
        if (!apiKey) {
            return res.status(404).json({
                success: false,
                message: "API key not found"
            });
        }
        if (apiKey.status === 'revoked') {
           return res.status(400).json({
                success: false,
                message: "API key is already revoked"
            });
        }

        apiKey.status = 'revoked';
        await apiKey.save();
        res.status(200).json({
            success: true,
            message: "API key revoked successfully"
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error occured while revoking API key' });
    }
}

exports.updateApiKey = async (req,res)=>{
    try{
        const {id} = req.params;
        const {name,rateLimit,windowSeconds} = req.body;
        const apiKey = await ApiKey.findById(id);
        if(!apiKey){
            return res.status(404).json({
                success:false,
                message:'No apikey found'
            });
        }
        const previousWindow = apiKey.windowSeconds;
        if(name!==undefined){
            if(typeof name!== 'string' || !name.trim()){
                return  res.status(400).json({
                    success:false,
                    message:'Invalid name'
                })
            }
            apiKey.name = name.trim(); 
        }
        if (rateLimit !== undefined) {
            if (!Number.isInteger(rateLimit) || rateLimit < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid rate limit"
                });
            }
            apiKey.rateLimit = rateLimit;
        }

        if (windowSeconds !== undefined) {
            if (!Number.isInteger(windowSeconds) || windowSeconds < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid window duration"
                });
            }
            apiKey.windowSeconds = windowSeconds;
        }
        const windowChanged = previousWindow!==apiKey.windowSeconds; 
        await apiKey.save();
        if(windowChanged){
           await redis.del(`ratelimit:${apiKey.id}`);
        }
        res.status(200).json({
            status:'success',
            data:{
                id:apiKey._id,
                name:apiKey.name,
                rateLimit:apiKey.rateLimit,
                windowSeconds:apiKey.windowSeconds
            }
        });

    }catch(error){
        console.log(error);
        res.status(500).json({
            status:'failed',
            message:'Internal server error'
        })
    }
}
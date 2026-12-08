const ApiKey = require('../models/apiKeys');
const { generateApiKey, hashApiKey } = require('../utils/apiKey');
const adminAuth = require('../middleware/adminAuth');
const {createApiKey,revokeApiKey,updateApiKey} = require('../controllers/apiKeyController');
const {createRouteLimit,getRouteLimits,updateRouteLimit} = require('../controllers/routeLimitController');
const express  = require('express');
const router = express.Router();

router.post('/generate',createApiKey);
router.patch('/revoke/:id',adminAuth,revokeApiKey);
router.patch('/update/:id',adminAuth,updateApiKey);
router.post('/route-limits',adminAuth,createRouteLimit);
router.get('/route-limits/:id',adminAuth,getRouteLimits);
router.patch('/route-limits/:routeLimitId',adminAuth,updateRouteLimit);
module.exports = router;
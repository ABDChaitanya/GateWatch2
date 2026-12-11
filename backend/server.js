const express = require('express');
const app = express();
require('dotenv').config();
const helmet = require('helmet');
const cors = require('cors');

// var restream = function(proxyReq, req, res, options) {
//     if (req.body) {
//         let bodyData = JSON.stringify(req.body);
//         // incase if content-type is application/x-www-form-urlencoded -> we need to change to application/json
//         proxyReq.setHeader('Content-Type','application/json');
//         proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
//         // stream the content
//         proxyReq.write(bodyData);
//     }
// }

const proxyRouter = require('./routers/proxy');
const apiRouter = require('./routers/apiKeyRoutes');
const apiKeyAuth = require('./middleware/adminAuth');
const rateLimiter = require('./middleware/rateLimitter');
const createRouteLimit = require('./controllers/routeLimitController');
const adminAuth = require('./middleware/adminAuth');
const redis = require('./config/redis');
const mongoose = require('mongoose');
const routeRateLimiter= require('./middleware/routeRateLimiter');

// app.get('/example1',(req,res)=>{
//     console.log(req.body);
//     return res.status(200).json({
//         status:"success"
//     })
// })
// app.use('/example2',(req,res)=>{
//     console.log(req.body);
//     return res.status(200).json({
//         status:"success"
//     })
// })

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.get('/health', (req, res) => {
    res.status(200).json({
        status: "success",
        message: "GateWatch API is watching"
    });
});

app.use('/admin/api-keys', apiRouter);

app.use(adminAuth, rateLimiter,routeRateLimiter, proxyRouter);
   
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route is not found"
    });
});

const PORT = process.env.PORT || 4000;

    mongoose.connect(process.env.MONGO_URI.replace('<PASSWORD>', process.env.MONGO_PASSWORD)).then(() => {
        console.log("Connected to MongoDB");
        app.listen(PORT, () => {
            console.log(`GAteWath API is running on port ${PORT}`);
        })
    }).catch((err) => {
        console.error("Error connecting to MongoDB:", err);
        process.exit(1);
    });

const checkRedisConnection = async () => {
    try {
        await redis.ping();
        console.log("Connected to Redis");
    } catch (error) {
        console.error("Failed to connect to Redis:", error.message);
        process.exit(1); // Optional: exit if Redis is required for startup
    }
};

checkRedisConnection();

// module.exports = restream;
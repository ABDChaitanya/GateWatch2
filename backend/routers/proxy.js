const express = require('express');
const { createProxyMiddleware,fixRequestBody } = require('http-proxy-middleware');
const services = require('../config/services');
// var restream =  require('./../server');
const router = express.Router();
// onProxyReq: restream,
services.forEach((service) => {
    if (!service.url || !service.path || !service.upstreamPrefix) {
        throw new Error('Missing target for service: ' + service.name);
    }
    router.use(service.path, createProxyMiddleware({
        target: service.url,
        changeOrigin: true,
            pathRewrite: (path) => {
                return service.upstreamPrefix+ path;
            },
        proxyTimeout: 10000,
        timeout: 12000,
        on: {
            proxyReq: fixRequestBody,
            error: (err, req, res) => {
                console.error('Proxy error for service: ' + service.name, err);
                if (!res.headersSent && !res.destroyed) {
                    res.status(502).json({
                        success: false,
                        message: "Upstream service unavailable",
                        service: service.name
                    });
                }
            },
        },
    }));
    console.log(`Proxying ${service.name} at ${service.path} to ${service.url}`);
});
module.exports = router;
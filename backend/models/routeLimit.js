const mongoose = require('mongoose');

const routeLimitSchema = new mongoose.Schema({
    apiKey:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'ApiKey',
        required:true
    },
    method:{
        type:String,
        enum:['GET','POST','PATCH','PUT','DELETE','*'],
        default:'*',
        required:true
    },
    pathPrefix:{
        type:String,
        required:true,
        trim:true
    },
    rateLimit:{
        type:Number,
        min:1,
        required:true
    },
    windowSeconds:{
        type:Number,
        required:true,
        min:1
    }
},
{
    timestamps:true
});
routeLimitSchema.index({apiKey:1,method:1,pathPrefix:1},{unique:true});
module.exports = mongoose.model('RouteLimit',routeLimitSchema);
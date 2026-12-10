const matchRouteLimits = function(routeLimits,requestMethod,requestPath){
    var data;
    data = routeLimits.find(item=>(item.method===requestMethod && requestPath.startsWith(item.pathPrefix) ||
requestPath.startsWith(item.pathPrefix + "/")));
    if(!data){
        data = routeLimits.find(item=>(item.method==='*' && requestPath.startsWith(item.pathPrefix) ||
requestPath.startsWith(item.pathPrefix + "/")));
    }
    return data??null;
}
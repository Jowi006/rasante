const { getDefaultConfig } = require('expo/metro-config');
const c = getDefaultConfig(__dirname);
c.resolver.assetExts.push('pbf', 'db', 'html');
module.exports = c;

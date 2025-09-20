function generateValue(tagDef) {
    switch (tagDef.dataType.toLowerCase()) {
      case "int":
        return randomInt(tagDef.min, tagDef.max);
  
      case "float":
        return randomFloat(tagDef.min, tagDef.max);
  
      case "string":
        return tagDef.options
          ? tagDef.options[Math.floor(Math.random() * tagDef.options.length)]
          : "";
  
      default:
        return null;
    }
  }
  
  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  
  function randomFloat(min, max) {
    return (Math.random() * (max - min) + min).toFixed(2);
  }
  
  module.exports = { generateValue };
  
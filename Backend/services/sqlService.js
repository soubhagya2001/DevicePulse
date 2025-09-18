const SqlRepository = require("../repositories/sqlRepository");

class SqlService{

    constructor(){
        this.sqlRepository = new SqlRepository();
    }

    async getAllTableSchema(){
        const dbSchema = await this.sqlRepository.getTableSchema()
        // console.log(`DB Schema : ${JSON.stringify(dbSchema)}`)
        return dbSchema;
    }

    async executeQuery(query){
        const queryResult = await this.sqlRepository.queryToExecute(query)
        return queryResult;
    }
}

module.exports = SqlService;
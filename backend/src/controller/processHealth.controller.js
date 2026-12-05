import ProcessHealth from "../model/processHealth.model.js";
import ErrorWrapper from "../utils/ErrorWrapper.js";
import ErrorHandler from "../utils/ErrorHandler.js";

export const postProcessHealth = ErrorWrapper(async(req,res,next)=>{

    const {
        applicationName,
        processName,
        processId,
        status,
        cpuUsage,
        memoryUsage,
        timestamp
    } = req.body;

    if(!applicationName || !processName || !status){
        throw new ErrorHandler(400,"Application name, process name and status are required");
    }

    if(!["running","stopped"].includes(status)){
        throw new ErrorHandler(400,"Invalid process status");
    }

    const processHealth = await ProcessHealth.create({
        agentId: req.agent.agentId,
        applicationName,
        processName,
        processId: processId || null,
        status,
        cpuUsage: cpuUsage ?? null,
        memoryUsage: memoryUsage ?? null,
        timestamp: timestamp ? new Date(timestamp) : new Date()
    });

    return res.status(201).json({
        success: true,
        message: "Process health recorded successfully",
        data: processHealth
    });
});


export const getProcessHealth = ErrorWrapper(async(req,res,next)=>{

    const { applicationName } = req.query;

    const filter = {
        agentId: req.params.agentId
    };

    if(applicationName){
        filter.applicationName = applicationName;
    }

    const processHealth = await ProcessHealth.find(filter)
        .sort({ timestamp: -1 })
        .limit(100);

    return res.status(200).json({
        success: true,
        count: processHealth.length,
        data: processHealth
    });
});
process.title = "DemoPaymentApp";

import express from "express";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import { writeLog } from "./logger.js";

const app = express();

app.use(express.json());

const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve the DemoPaymentApp webpage
app.use(express.static(path.join(__dirname, "../public")));
// Request logging
app.use((req,res,next)=>{

    const startTime = Date.now();

    res.on("finish",()=>{

        const responseTime = Date.now() - startTime;

        if(res.statusCode >= 400){

            writeLog(
                res.statusCode >= 500 ? "error" : "warn",
                `HTTP ${res.statusCode} ${req.method} ${req.originalUrl}`,
                {
                    statusCode: res.statusCode,
                    method: req.method,
                    route: req.originalUrl,
                    responseTime: responseTime
                }
            );
        }
    });

    next();
});


// Normal health endpoint
app.get("/health",(req,res)=>{

    res.status(200).json({
        success:true,
        message:"Demo Application is Healthy"
    });
});


// Normal payment endpoint
app.post("/api/payment",(req,res)=>{

    const { amount } = req.body;

    if(!amount){

        return res.status(400).json({
            success:false,
            message:"Payment Amount is Required"
        });
    }

    res.status(200).json({
        success:true,
        message:"Payment Processed Successfully",
        amount:amount
    });
});


// Simulated server error
app.get("/test/500",(req,res)=>{

    res.status(500).json({
        success:false,
        message:"Internal Server Error"
    });
});


// Simulated database failure
app.get("/test/database-error",(req,res)=>{

    const error = new Error(
        "MongoDB connection timeout"
    );

    error.name = "MongoServerSelectionError";

    throw error;
});


// Simulated application exception
app.get("/test/exception",(req,res)=>{

    try{

        const user = undefined;

        user.name;

        res.status(200).json({
            success:true
        });

    }catch(error){

        error.statusCode = 500;

        throw error;
    }
});


// 404 handler
app.use((req,res)=>{

    res.status(404).json({
        success:false,
        message:"Route Not Found"
    });
});


// Central error handler
app.use((error,req,res,next)=>{

    writeLog(
        error.statusCode === 500 ? "error" : "error",
        error.message,
        {
            statusCode: error.statusCode || 500,
            method: req.method,
            route: req.originalUrl,
            errorName: error.name,
            stackTrace: error.stack
        }
    );

    res.status(error.statusCode || 500).json({
        success:false,
        message:error.message || "Internal Server Error"
    });
});


app.listen(PORT,()=>{

    writeLog(
        "info",
        `Demo application started on port ${PORT}`
    );

    console.log(
        `Demo Application running on port ${PORT}`
    );
});

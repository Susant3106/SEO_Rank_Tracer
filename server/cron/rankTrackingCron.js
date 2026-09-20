import cron from "node-cron";
import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js";


export function startRankTrackingCron(){
    cron.schedule("0 6 * * *", async ()=>{
        console.log("Starting daily rank tracking...");
        try {
            const activeTackings = await KeywordTracking.find({active: true})
            for(const tracking of activeTackings){
                tracking.status - "checking";
                await tracking.save()

                const result = await keywordTracking(tracking)
                //Dealy between checks to avoid rate limiting 
                await new Promise((r)=> setTimeout(r, 10000 + Math.random() * 5000 ))
            }
        } catch (error) {
            console.error("[CRON] Rank Tracking Cron Error", error.message)
        }
    })
    console.log("Rank Tracking Cron Job Scheduled")
}
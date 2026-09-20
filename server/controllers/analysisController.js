import Analysis from "../models/Analysis.js";
import { analyzeSeoData } from "../services/geminiServices.js";
import { scrapeUrl } from "../services/scraperService.js";


//Analyze a URL
export const analyzeUrl = async (req, res) => {
   try {
    const {url}= req.body;
    if(!url) return re.status(400).jon({success: false,
        message: "URL is required",});
    // Validate URL format
    let validUrl;
    try{
        validUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
    }catch(error){
        return res.status(400).json({success: false, message : "Invalid URL format"})
    }
    // create analysis record with pending status 
    const analysis = await Analysis.create({userId: req.userId, url: validUrl.href, status: "processing"});
    //Send immediate response with pending status
    res.json({success: true, message: "Analysis started", analysisId: analysis._id })

    // Run Scraping and analysis in background
    try {
        // Step1 : Scrape the URL with BrowserBase
        const scrapeResult = await scrapeUrl(validUrl.href);
        console.log("SCRAPER RESULT:");
         console.log(scrapeResult);

        if (!scrapeResult.success) {
            console.error("Scraping failed:", scrapeResult.error);
        
            analysis.status = "failed";
            await analysis.save();
        
            return;
        }

        // step 2: Analyze with Gemini AI
        const aiResult = await analyzeSeoData(scrapeResult.data);
        console.log("AI RESULT:");
        console.log(aiResult);
     
        if (!aiResult.success) {
            console.error("Gemini failed:", aiResult.error);
        
            analysis.status = "failed";
            await analysis.save();
        
            return;
        }

         //Step 3: Save results
         analysis.overallScore = aiResult.data.overallScore;
         analysis.categories = aiResult.data.categories;
         
         analysis.metaData = scrapeResult.data.metaData;
         analysis.headings = scrapeResult.data.headings;
         analysis.links = scrapeResult.data.links;
         analysis.images = scrapeResult.data.images;
         
         analysis.keywords = aiResult.data.keywords;
         analysis.issues = aiResult.data.issues;
         
         analysis.loadTime = scrapeResult.data.loadTime;
         analysis.pageSize = scrapeResult.data.pageSize;
         analysis.wordCount = scrapeResult.data.wordCount;
         
         analysis.status = "completed";

        await analysis.save();
        console.log("Analysis saved successfully");
        console.log(analysis);
        console.log("========== SAVED ANALYSIS ==========");
        console.log(analysis);
        console.log("==================================="); 
        
    } catch (bgError) {
        console.error("Background analysis error:", bgError.message);
        try {
            analysis.status = "failed";
            await analysis.save()
        } catch (saveError) {
            console.error("Failed to ave failed status:", saveError.message);
        }
    }

   } catch (error) {
     console.error("Analyze URL error:", error.message);
     if(!res.headersSent){
        res.status(500).json({success: false, message :"Server error"})
     }
   }
}

//Get Analysis by ID
export const getAnalysis = async (req, res) => {
   try {
    const analysis = await Analysis.findOne({_id: req.params.id, userId: req.userId})

    if(!analysis) return res.status(404).json({success: false, message : "Analysis not found"});

    res.json({success: true, analysis});
   } catch (error) {
    console.error("Get analysis error:", error.message);
    res.status(500).json({success:false, message: "Server error"});
   }
}

//Get  All Analysis for user
export const getAnalyses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit= parseInt(req.query.limit) || 10;
        const skip= (page-1)* limit;

        const analyses = await Analysis.find({userId:req.userId}).sort({createdAt: -1}).skip(skip).limit(limit).select("-issues -keywords");
    
        const total = await Analysis.countDocuments({userId: req.userId})
    
        res.json({success: true, analyses, pagination :{page, limit , total, pages: Math.ceil(total / limit)}});
       } catch (error) {
        console.error("Get analyses error:", error.message);
        res.status(500).json({success:false, message: "Server error"});
       }
}
//Delete Analysis
export const deleteAnalysis = async (req, res) => {
    try {
        await Analysis.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId,
        });
    
        res.json({success: true, message :"Analysis Deleted"});
       } catch (error) {
        console.error("Deleted analysis error:", error.message);
        res.status(500).json({success:false, message: "Server error"});
       }
}
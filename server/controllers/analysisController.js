import Analysis from "../models/Analysis.js";
import { analyzeSeoData } from "../services/geminiServices.js";
import { scrapeUrl } from "../services/scraperService.js";

// Analyze a URL (url is already validated and normalized by zod)
export const analyzeUrl = async (req, res) => {
    try {
        const { url } = req.body;

        // create analysis record with "processing" status
        const analysis = await Analysis.create({ userId: req.userId, url, status: "processing" });

        // send immediate response so a slow scrape never blocks the request
        res.json({ success: true, message: "Analysis started", analysisId: analysis._id });

        // run scraping and analysis in the background
        try {
            // Step 1: scrape the URL with Browserbase
            const scrapeResult = await scrapeUrl(url);

            if (!scrapeResult.success) {
                console.error("Scraping failed:", scrapeResult.error);
                analysis.status = "failed";
                await analysis.save();
                return;
            }

            // Step 2: analyze with Gemini
            const aiResult = await analyzeSeoData(scrapeResult.data);

            if (!aiResult.success) {
                console.error("Gemini failed:", aiResult.error);
                analysis.status = "failed";
                await analysis.save();
                return;
            }

            // Step 3: save results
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
        } catch (bgError) {
            console.error("Background analysis error:", bgError.message);
            try {
                analysis.status = "failed";
                await analysis.save();
            } catch (saveError) {
                console.error("Failed to save failed status:", saveError.message);
            }
        }
    } catch (error) {
        console.error("Analyze URL error:", error.message);
        if (!res.headersSent) {
            res.status(500).json({ success: false, message: "Server error" });
        }
    }
};

// Get analysis by ID (only if it belongs to the logged-in user)
export const getAnalysis = async (req, res) => {
    try {
        const analysis = await Analysis.findOne({ _id: req.params.id, userId: req.userId });

        if (!analysis) {
            return res.status(404).json({ success: false, message: "Analysis not found" });
        }

        res.json({ success: true, analysis });
    } catch (error) {
        console.error("Get analysis error:", error.message);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// Get all analyses for the logged-in user (paginated)
export const getAnalyses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const analyses = await Analysis.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select("-issues -keywords");

        const total = await Analysis.countDocuments({ userId: req.userId });

        res.json({ success: true, analyses, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) {
        console.error("Get analyses error:", error.message);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// Delete analysis
export const deleteAnalysis = async (req, res) => {
    try {
        await Analysis.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId,
        });

        res.json({ success: true, message: "Analysis deleted" });
    } catch (error) {
        console.error("Delete analysis error:", error.message);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
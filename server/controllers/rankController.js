import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js";

// Add a keyword to track
export const addKeyword = async (req, res) => {
    try {
        console.log("Request Body:", req.body);
        console.log("User ID:", req.userId);
        
        const { keyword, url } = req.body;

        if (!keyword || !url) {
            return res.status(400).json({
                success: false,
                message: "Keyword and URL are required",
            });
        }

        // Extract domain from URL
        let domain;
        let formattedUrl;

        try {
            formattedUrl = url.startsWith("http")
                ? url
                : `https://${url}`;

            const urlObj = new URL(formattedUrl);
            domain = urlObj.hostname.replace("www.", "");
        } catch {
            return res.status(400).json({
                success: false,
                message: "Invalid URL format",
            });
        }

        // Check if already tracking
        const existing = await KeywordTracking.findOne({
            userId: req.userId,
            keyword: keyword.toLowerCase().trim(),
            domain,
        });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Already tracking this keyword for this domain",
            });
        }

        // Create tracking entry
        const tracking = await KeywordTracking.create({
            userId: req.userId,
            keyword: keyword.toLowerCase().trim(),
            url: formattedUrl,
            domain,
            status: "checking",
        });

        // Respond immediately
        res.status(201).json({
            success: true,
            message: "Keyword tracking started",
            tracking,
        });

        // Run ranking in background
        keywordTracking(tracking).catch((err) => {
            console.error("Background keyword tracking error:", err);
        });

    } catch (error) {
        console.error("Add keyword error:", error);

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Already tracking this keyword",
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Get all tracked keywords
export const getKeywords = async (req, res) => {
    try {
        console.log("===== GET KEYWORDS =====");
        console.log("User ID:", req.userId);

        const keywords = await KeywordTracking.find({
            userId: req.userId,
        });

        console.log("Keywords Found:", keywords.length);

        res.json({
            success: true,
            keywords,
        });

    } catch (error) {
        console.error("Get keywords error:", error);

        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// Get single keyword
export const getKeyword = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found",
            });
        }

        res.json({
            success: true,
            tracking,
        });
    } catch (error) {
        console.error("Get keyword error:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Refresh keyword ranking
export const refreshKeyword = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found",
            });
        }

        tracking.status = "checking";
        await tracking.save();

        res.json({
            success: true,
            message: "Rank check started",
        });

        keywordTracking(tracking).catch((err) => {
            console.error("Background refresh error:", err);
        });

    } catch (error) {
        console.error("Refresh keyword error:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Delete keyword
export const deleteKeyword = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found",
            });
        }

        res.json({
            success: true,
            message: "Keyword tracking deleted successfully",
        });

    } catch (error) {
        console.error("Delete keyword error:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Toggle tracking
export const toggleTracking = async (req, res) => {
    try {
        const tracking = await KeywordTracking.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!tracking) {
            return res.status(404).json({
                success: false,
                message: "Keyword tracking not found",
            });
        }

        tracking.active = !tracking.active;
        await tracking.save();

        res.json({
            success: true,
            tracking,
        });

    } catch (error) {
        console.error("Toggle tracking error:", error);

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};
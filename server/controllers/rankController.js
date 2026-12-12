import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js";

// Add a keyword to track (keyword and url are already validated by zod)
export const addKeyword = async (req, res) => {
    try {
        const { keyword, url } = req.body;

        // url is already a full, valid http(s) address
        const domain = new URL(url).hostname.replace("www.", "");
        const cleanKeyword = keyword.toLowerCase().trim();

        // check if already tracking
        const existing = await KeywordTracking.findOne({
            userId: req.userId,
            keyword: cleanKeyword,
            domain,
        });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Already tracking this keyword for this domain",
            });
        }

        // create tracking entry
        const tracking = await KeywordTracking.create({
            userId: req.userId,
            keyword: cleanKeyword,
            url,
            domain,
            status: "checking",
        });

        // respond immediately
        res.status(201).json({
            success: true,
            message: "Keyword tracking started",
            tracking,
        });

        // run ranking in background
        keywordTracking(tracking).catch((err) => {
            console.error("Background keyword tracking error:", err.message);
        });
    } catch (error) {
        console.error("Add keyword error:", error.message);

        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Already tracking this keyword for this domain",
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
        const keywords = await KeywordTracking.find({
            userId: req.userId,
        });

        res.json({
            success: true,
            keywords,
        });
    } catch (error) {
        console.error("Get keywords error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error",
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
        console.error("Get keyword error:", error.message);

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
            console.error("Background refresh error:", err.message);
        });
    } catch (error) {
        console.error("Refresh keyword error:", error.message);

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
        console.error("Delete keyword error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// Toggle tracking on/off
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
        console.error("Toggle tracking error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};
import { rankTracker } from "./rankTrackerService.js";

export async function keywordTracking(tracking) {
    try {

        let result;

        // Try up to 2 times
        for (let attempt = 1; attempt <= 2; attempt++) {

            result = await rankTracker(
                tracking.keyword,
                tracking.domain
            );

            if (result.success && result.data.totalResultsScanned > 0) {
                break;
            }

            if (attempt < 2) {
                await new Promise((resolve) => setTimeout(resolve, 5000));
            }
        }

        if (result.success) {

            const prev = tracking.currentPosition;

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            tracking.currentPosition = result.data.position;
            tracking.currentPage = result.data.page;
            tracking.competitors = result.data.competitors;
            tracking.lastChecked = new Date();

            tracking.status = "completed";
            tracking.failureReason = "";

            tracking.positionChange =
                prev && result.data.position
                    ? prev - result.data.position
                    : 0;

            if (
                result.data.position &&
                (!tracking.bestPosition ||
                    result.data.position < tracking.bestPosition)
            ) {
                tracking.bestPosition = result.data.position;
            }

            const historyEntry = {
                date: today,
                position: result.data.position,
                page: result.data.page,
                title: result.data.title,
                snippet: result.data.snippet,
            };

            const index = tracking.rankHistory.findIndex(
                (h) =>
                    new Date(h.date).toDateString() ===
                    today.toDateString()
            );

            if (index >= 0) {
                tracking.rankHistory[index] = historyEntry;
            } else {
                tracking.rankHistory.push(historyEntry);
            }

        } else {

            tracking.status = "failed";

            if (
                result.error.includes("Free plan") ||
                result.error.includes("browser minutes") ||
                result.error.includes("concurrent sessions")
            ) {
                tracking.failureReason =
                    "Browserbase free plan quota reached.";
            } else {
                tracking.failureReason = result.error;
            }
        }

        await tracking.save();

        return result;

    } catch (err) {

        console.error("Rank update error:", err.message);

        tracking.status = "failed";
        tracking.failureReason = err.message;

        await tracking.save().catch(() => {});

        return {
            success: false,
            error: err.message,
        };
    }
}
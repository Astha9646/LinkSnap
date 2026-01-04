#include "base62/base62.h"
#include "cache/lru_cache.h"
#include "db/db_wrapper.h"
#include "repository/analytics_repository.h"
#include "repository/url_repository.h"

#include <crow_all.h>

#include <cstdint>
#include <optional>
#include <string>
#include <iostream>

namespace {

constexpr std::size_t kCacheCapacity = 1024;  // Tunable based on traffic/footprint.
constexpr const char* kHostPrefix = "http://localhost:18080/";

}  // namespace

int main() {
    crow::SimpleApp app;

    // Initialize DB.
    shortener::DbWrapper db("url_shortener.db");
    if (!db.initialize()) {
        std::cerr << "Failed to initialize database: " << db.lastError() << std::endl;
        return 1;
    }

    shortener::UrlRepository url_repo(db);
    shortener::AnalyticsRepository analytics_repo(db);
    shortener::LruCache<std::string, std::string> cache(kCacheCapacity);

    // Global CORS policy (simple and permissive for the demo).
    app.after_request([](const crow::request&, crow::response& res) {
        res.add_header("Access-Control-Allow-Origin", "*");
        res.add_header("Access-Control-Allow-Headers", "Content-Type, User-Agent");
        res.add_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    });

    // OPTIONS /shorten for CORS preflight.
    CROW_ROUTE(app, "/shorten").methods(crow::HTTPMethod::Options)(
        []() {
            crow::response res(204);
            res.add_header("Access-Control-Allow-Origin", "*");
            res.add_header("Access-Control-Allow-Headers", "Content-Type, User-Agent");
            res.add_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            return res;
        });

    // POST /shorten
    CROW_ROUTE(app, "/shorten").methods(crow::HTTPMethod::Post)(
        [&](const crow::request& req) {
            const auto body = crow::json::load(req.body);
            if (!body || !body.has("long_url")) {
                return crow::response(400, "Missing long_url");
            }
            const std::string long_url = body["long_url"].s();
            if (long_url.empty()) {
                return crow::response(400, "long_url cannot be empty");
            }

            auto record = url_repo.createOrGet(long_url);
            if (!record.has_value()) {
                return crow::response(500, "Failed to persist URL");
            }

            const std::string short_key = shortener::Base62::encode(record->id);
            cache.put(short_key, record->long_url);

            crow::json::wvalue res;
            res["short_url"] = std::string(kHostPrefix) + short_key;
            return crow::response{res};
        });

    // GET /analytics/{short}
    CROW_ROUTE(app, "/analytics/<string>").methods(crow::HTTPMethod::Get)(
        [&](const crow::request&, const std::string& short_key) {
            auto id_opt = shortener::Base62::decode(short_key);
            if (!id_opt) {
                return crow::response(400, "Invalid short URL");
            }

            auto analytics = analytics_repo.fetchAnalytics(*id_opt);
            if (!analytics) {
                return crow::response(404);
            }

            crow::json::wvalue res;
            res["short_url"] = short_key;
            res["long_url"] = analytics->url.long_url;
            res["click_count"] = analytics->click_count;
            res["access_history"] = crow::json::wvalue::list(analytics->history.size());
            for (std::size_t i = 0; i < analytics->history.size(); ++i) {
                res["access_history"][i]["accessed_at"] = analytics->history[i].accessed_at;
                res["access_history"][i]["user_agent"] = analytics->history[i].user_agent;
            }
            return crow::response{res};
        });

    // GET /{short}
    CROW_ROUTE(app, "/<string>").methods(crow::HTTPMethod::Get)(
        [&](const crow::request& req, const std::string& short_key) {
            std::string long_url;
            std::uint64_t url_id = 0;

            auto cached = cache.get(short_key);
            if (cached) {
                long_url = *cached;
                auto decoded = shortener::Base62::decode(short_key);
                if (decoded) {
                    url_id = *decoded;
                }
            } else {
                auto decoded = shortener::Base62::decode(short_key);
                if (!decoded) {
                    return crow::response(404);
                }
                url_id = *decoded;
                auto record = url_repo.findById(url_id);
                if (!record) {
                    return crow::response(404);
                }
                long_url = record->long_url;
                cache.put(short_key, long_url);
            }

            // Log analytics (best-effort).
            const std::string user_agent = req.get_header_value("User-Agent");
            analytics_repo.logClick(url_id, user_agent);

            crow::response resp(302);
            resp.add_header("Location", long_url);
            return resp;
        });

    app.port(18080).multithreaded().run();
    return 0;
}


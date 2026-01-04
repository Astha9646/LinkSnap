// Thread-safe LRU cache.
// Uses std::list for O(1) reordering and std::unordered_map for O(1) lookup.
// Intended for short_url -> long_url caching.
#pragma once

#include <list>
#include <mutex>
#include <optional>
#include <unordered_map>
#include <utility>

namespace shortener {

template <typename Key, typename Value>
class LruCache {
public:
    explicit LruCache(std::size_t capacity) : capacity_(capacity) {}

    LruCache(const LruCache&) = delete;
    LruCache& operator=(const LruCache&) = delete;
    LruCache(LruCache&&) = delete;
    LruCache& operator=(LruCache&&) = delete;

    // Returns a copy of the value if present and promotes entry to MRU.
    std::optional<Value> get(const Key& key) {
        std::lock_guard<std::mutex> lock(mutex_);
        auto it = map_.find(key);
        if (it == map_.end()) {
            return std::nullopt;
        }
        touch(it);
        return it->second.second;
    }

    // Insert or update value; moves entry to MRU. Evicts LRU when over capacity.
    void put(const Key& key, const Value& value) {
        std::lock_guard<std::mutex> lock(mutex_);
        auto it = map_.find(key);
        if (it != map_.end()) {
            it->second.second = value;
            touch(it);
            return;
        }

        order_.push_front(key);
        map_[key] = {order_.begin(), value};

        if (map_.size() > capacity_) {
            evictOne();
        }
    }

    std::size_t size() const {
        std::lock_guard<std::mutex> lock(mutex_);
        return map_.size();
    }

    std::size_t capacity() const noexcept { return capacity_; }

private:
    using ListIt = typename std::list<Key>::iterator;
    using MapValue = std::pair<ListIt, Value>;

    void touch(typename std::unordered_map<Key, MapValue>::iterator it) {
        order_.splice(order_.begin(), order_, it->second.first);
        it->second.first = order_.begin();
    }

    void evictOne() {
        if (order_.empty()) {
            return;
        }
        const Key& lru_key = order_.back();
        map_.erase(lru_key);
        order_.pop_back();
    }

    const std::size_t capacity_;
    mutable std::mutex mutex_;
    std::list<Key> order_;  // Front = MRU, back = LRU.
    std::unordered_map<Key, MapValue> map_;
};

}  // namespace shortener


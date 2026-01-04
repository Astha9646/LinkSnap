cmake_minimum_required(VERSION 3.15)
project(url_shortener_backend LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_executable(url_shortener
    src/main.cpp
    src/base62/base62.cpp
    src/db/db_wrapper.cpp
    src/repository/url_repository.cpp
    src/repository/analytics_repository.cpp
)

target_include_directories(url_shortener PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}/src
)

find_package(SQLite3 REQUIRED)
target_link_libraries(url_shortener PRIVATE SQLite::SQLite3)

# Crow is header-only; set CROW_INCLUDE_DIR to a custom path if needed.
if(DEFINED CROW_INCLUDE_DIR)
    target_include_directories(url_shortener PRIVATE ${CROW_INCLUDE_DIR})
endif()

if(WIN32)
    target_link_libraries(url_shortener PRIVATE ws2_32)
endif()

target_compile_definitions(url_shortener PRIVATE CROW_MAIN)


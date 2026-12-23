# windows/CMakeLists.txt 끝에서 불러온다. 원본 파일의 수정을 한 줄로 줄이기 위해 여기에 모은다.
set(_td_version_file "${CMAKE_CURRENT_LIST_DIR}/../../../custom/version.json")
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${_td_version_file}")
file(READ "${_td_version_file}" _td_version_json)
string(JSON TUNNELDESK_VERSION GET "${_td_version_json}" version)
target_compile_definitions(host PUBLIC TUNNELDESK_VERSION="${TUNNELDESK_VERSION}")

if(TAILREMOTE_BUILD_TESTS)
  add_executable(test_tunneldesk tests/custom/test_tunneldesk.cpp)
  target_link_libraries(test_tunneldesk PRIVATE host)
  target_compile_options(test_tunneldesk PRIVATE /utf-8)
  add_test(NAME test_tunneldesk COMMAND test_tunneldesk)
endif()

# APP-005: 리소스 컴파일러는 아이콘 파일의 변경을 추적하지 않는다.
file(GLOB _td_icon "${CMAKE_CURRENT_SOURCE_DIR}/Packaging/*.ico")
set_source_files_properties(Packaging/Icon.rc PROPERTIES OBJECT_DEPENDS "${_td_icon}")

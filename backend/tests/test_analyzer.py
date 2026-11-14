
from analyzer import analyze_python


def test_detect_syntax_error():
    result = analyze_python("def add(")
    assert result["issues_found"] == 1
    assert result["findings"][0]["type"] == "Syntax Error"


def test_detect_unused_import():
    result = analyze_python("import os\nprint('Hello')")
    assert any(f["type"] == "Unused Import" for f in result["findings"])


def test_detect_mutable_default():
    result = analyze_python("def add(items=[]):\n    return items")
    assert any(f["type"] == "Mutable Default Argument" for f in result["findings"])


def test_detect_bare_except():
    code = "try:\n    print('Hello')\nexcept:\n    pass"
    result = analyze_python(code)
    assert any(f["type"] == "Bare Except" for f in result["findings"])


def test_detect_boolean_comparison():
    code = "def check(value):\n    return value == True"
    result = analyze_python(code)
    assert any(f["type"] == "Boolean Comparison" for f in result["findings"])


def test_clean_code():
    code = "def add(a, b):\n    return a + b"
    result = analyze_python(code)
    assert result["issues_found"] == 0


def test_detect_wildcard_import():
    result = analyze_python("from math import *")
    assert any(f["type"] == "Wildcard Import" for f in result["findings"])


def test_detect_silent_exception():
    code = "try:\n    print('Hello')\nexcept Exception:\n    pass"
    result = analyze_python(code)
    assert any(f["type"] == "Silent Exception" for f in result["findings"])


def test_detect_none_comparison():
    code = "def check(value):\n    return value == None"
    result = analyze_python(code)
    assert any(f["type"] == "None Comparison" for f in result["findings"])


def test_detect_unsafe_dynamic_execution():
    code = "result = eval('10 + 20')"
    result = analyze_python(code)
    assert any(f["type"] == "Unsafe Dynamic Execution" for f in result["findings"])


def test_detect_shell_command_execution():
    code = "import os\nos.system('echo Hello')"
    result = analyze_python(code)
    assert any(f["type"] == "Shell Command Execution" for f in result["findings"])


def test_detect_mutable_default_factory():
    code = "def create(items=list()):\n    return items"
    result = analyze_python(code)
    assert any(f["type"] == "Mutable Default Argument" for f in result["findings"])


def test_detect_too_many_function_arguments():
    code = """
def calculate(a, b, c, d, e, f):
    return a + b + c + d + e + f
"""
    result = analyze_python(code)
    assert any(f["type"] == "Too Many Function Arguments" for f in result["findings"])


def test_detect_deeply_nested_code():
    code = """
def check(value):
    if value > 0:
        for item in range(5):
            while item > 0:
                if value > item:
                    return True
    return False
"""
    result = analyze_python(code)
    assert any(f["type"] == "Deeply Nested Code" for f in result["findings"])


def test_detect_long_function():
    code = "def long_function():\n"
    code += "    value = 0\n" * 31
    code += "    return value\n"

    result = analyze_python(code)
    assert any(f["type"] == "Long Function" for f in result["findings"])


def test_detect_debug_print_statement():
    code = """
def calculate():
    print("Debugging")
    return 10
"""
    result = analyze_python(code)
    assert any(f["type"] == "Debug Print Statement" for f in result["findings"])

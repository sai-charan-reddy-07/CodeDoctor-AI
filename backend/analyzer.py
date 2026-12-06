
import ast
import re


def get_max_nesting_depth(function_node):
    control_nodes = (
        ast.If, ast.For, ast.AsyncFor, ast.While,
        ast.With, ast.AsyncWith, ast.Try, ast.Match
    )

    max_depth = 0

    def visit(node, depth):
        nonlocal max_depth

        if node is not function_node and isinstance(
            node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)
        ):
            return

        if isinstance(node, control_nodes):
            depth += 1

        max_depth = max(max_depth, depth)

        for child in ast.iter_child_nodes(node):
            visit(child, depth)

    for statement in function_node.body:
        visit(statement, 0)

    return max_depth


def get_python_complexity(function_node):
    """Estimate cyclomatic complexity for one Python function."""
    complexity = 1

    decision_nodes = (
        ast.If, ast.For, ast.AsyncFor, ast.While,
        ast.ExceptHandler, ast.IfExp, ast.Assert
    )

    def visit(node, root=False):
        nonlocal complexity

        if not root and isinstance(
            node,
            (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Lambda)
        ):
            return

        if isinstance(node, decision_nodes):
            complexity += 1

        if isinstance(node, ast.BoolOp):
            complexity += max(0, len(node.values) - 1)

        if isinstance(node, ast.comprehension):
            complexity += len(node.ifs)

        for child in ast.iter_child_nodes(node):
            visit(child)

    visit(function_node, root=True)
    return complexity


def analyze_python(source_code: str):
    findings = []

    try:
        tree = ast.parse(source_code)
    except SyntaxError as error:
        return {
            "language": "python",
            "summary": "Syntax error detected.",
            "issues_found": 1,
            "findings": [
                {
                    "type": "Syntax Error",
                    "severity": "High",
                    "line": error.lineno,
                    "message": error.msg
                }
            ]
        }

    imported_names = {}
    used_names = set()
    credential_pattern = re.compile(
        r"(password|passwd|secret|api[_]?key|access[_]?token|auth[_]?token)",
        re.IGNORECASE
    )

    duplicate_function_bodies = {}

    for node in ast.walk(tree):

        # Import checks
        if isinstance(node, ast.Import):
            for alias in node.names:
                name = alias.asname or alias.name.split(".")[0]
                imported_names[name] = node.lineno

        elif isinstance(node, ast.ImportFrom):
            for alias in node.names:
                if alias.name == "*":
                    findings.append({
                        "type": "Wildcard Import",
                        "severity": "Medium",
                        "line": node.lineno,
                        "message": "Avoid wildcard imports. Import only the names you need."
                    })
                else:
                    name = alias.asname or alias.name
                    imported_names[name] = node.lineno

        # Variable usage
        elif isinstance(node, ast.Name):
            if isinstance(node.ctx, ast.Load):
                used_names.add(node.id)

        # Exception checks
        elif isinstance(node, ast.ExceptHandler):

            if node.type is None:
                findings.append({
                    "type": "Bare Except",
                    "severity": "Medium",
                    "line": node.lineno,
                    "message": "Avoid catching every exception without specifying its type."
                })

            elif (
                len(node.body) == 1
                and isinstance(node.body[0], ast.Pass)
            ):
                findings.append({
                    "type": "Silent Exception",
                    "severity": "Medium",
                    "line": node.lineno,
                    "message": "An exception is being ignored. Handle it or log the error."
                })

        # Function checks
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):

            argument_count = (
                len(node.args.posonlyargs)
                + len(node.args.args)
                + len(node.args.kwonlyargs)
                + (1 if node.args.vararg else 0)
                + (1 if node.args.kwarg else 0)
            )

            if argument_count > 5:
                findings.append({
                    "type": "Too Many Function Arguments",
                    "severity": "Medium",
                    "line": node.lineno,
                    "message": f"This function has {argument_count} arguments. Consider simplifying its parameters."
                })

            defaults = list(node.args.defaults)
            defaults.extend(
                default for default in node.args.kw_defaults
                if default is not None
            )

            for argument in defaults:
                if (
                    isinstance(argument, (ast.List, ast.Dict, ast.Set))
                    or (
                        isinstance(argument, ast.Call)
                        and isinstance(argument.func, ast.Name)
                        and argument.func.id in ("list", "dict", "set")
                    )
                ):
                    findings.append({
                        "type": "Mutable Default Argument",
                        "severity": "Medium",
                        "line": node.lineno,
                        "message": "Avoid mutable default arguments in functions."
                    })

            function_length = (
                getattr(node, "end_lineno", node.lineno) - node.lineno + 1
            )

            if function_length > 30:
                findings.append({
                    "type": "Long Function",
                    "severity": "Medium",
                    "line": node.lineno,
                    "message": f"This function contains {function_length} lines. Consider splitting it into smaller functions."
                })

            nesting_depth = get_max_nesting_depth(node)

            if nesting_depth > 3:
                findings.append({
                    "type": "Deeply Nested Code",
                    "severity": "Medium",
                    "line": node.lineno,
                    "message": f"This function has a nesting depth of {nesting_depth}. Consider simplifying the control flow."
                })

            complexity = get_python_complexity(node)

            if complexity > 10:
                findings.append({
                    "type": "High Code Complexity",
                    "severity": "Medium",
                    "line": node.lineno,
                    "message": f"This function has an estimated cyclomatic complexity of {complexity}. Consider simplifying its decision logic."
                })

            # Duplicate function body detection
            function_body = list(node.body)

            if (
                function_body
                and isinstance(function_body[0], ast.Expr)
                and isinstance(function_body[0].value, ast.Constant)
                and isinstance(function_body[0].value.value, str)
            ):
                function_body = function_body[1:]

            if len(function_body) >= 2:
                fingerprint = ast.dump(
                    ast.Module(body=function_body, type_ignores=[]),
                    include_attributes=False
                )

                if fingerprint in duplicate_function_bodies:
                    original_name = duplicate_function_bodies[fingerprint]

                    findings.append({
                        "type": "Duplicate Code",
                        "severity": "Medium",
                        "line": node.lineno,
                        "message": f"Function '{node.name}' has the same code as function '{original_name}'. Consider reusing a shared function."
                    })
                else:
                    duplicate_function_bodies[fingerprint] = node.name

        # Comparison checks
        elif isinstance(node, ast.Compare):

            if isinstance(node.ops[0], (ast.Eq, ast.NotEq)):
                for comparator in node.comparators:
                    if (
                        isinstance(comparator, ast.Constant)
                        and isinstance(comparator.value, bool)
                    ):
                        findings.append({
                            "type": "Boolean Comparison",
                            "severity": "Low",
                            "line": node.lineno,
                            "message": "Use the boolean value directly instead of comparing with True or False."
                        })
                        break

            operands = [node.left] + node.comparators

            for operator, left, right in zip(
                node.ops, operands, operands[1:]
            ):
                if (
                    isinstance(operator, (ast.Eq, ast.NotEq))
                    and (
                        isinstance(left, ast.Constant) and left.value is None
                        or isinstance(right, ast.Constant) and right.value is None
                    )
                ):
                    findings.append({
                        "type": "None Comparison",
                        "severity": "Low",
                        "line": node.lineno,
                        "message": "Use 'is None' or 'is not None' instead of equality comparison."
                    })
                    break

        # Function call checks
        elif isinstance(node, ast.Call):

            if isinstance(node.func, ast.Name):

                if node.func.id in ("eval", "exec"):
                    findings.append({
                        "type": "Unsafe Dynamic Execution",
                        "severity": "High",
                        "line": node.lineno,
                        "message": f"Using {node.func.id}() can execute dynamically supplied code. Avoid it when possible."
                    })

                elif node.func.id == "print":
                    findings.append({
                        "type": "Debug Print Statement",
                        "severity": "Low",
                        "line": node.lineno,
                        "message": "Review this print() statement and remove temporary debugging output if it is no longer needed."
                    })

            if (
                isinstance(node.func, ast.Attribute)
                and isinstance(node.func.value, ast.Name)
                and node.func.value.id == "os"
                and node.func.attr == "system"
            ):
                findings.append({
                    "type": "Shell Command Execution",
                    "severity": "High",
                    "line": node.lineno,
                    "message": "Review os.system() usage. Prefer safer subprocess APIs with argument lists."
                })

        # Duplicate dictionary key checks
        elif isinstance(node, ast.Dict):
            seen_keys = set()

            for key in node.keys:
                if isinstance(key, ast.Constant):
                    try:
                        if key.value in seen_keys:
                            findings.append({
                                "type": "Duplicate Dictionary Key",
                                "severity": "Medium",
                                "line": key.lineno,
                                "message": f"The dictionary contains a duplicate key: {key.value!r}."
                            })
                        else:
                            seen_keys.add(key.value)
                    except TypeError:
                        pass

        # Possible hardcoded credentials
        elif isinstance(node, (ast.Assign, ast.AnnAssign)):

            targets = (
                node.targets
                if isinstance(node, ast.Assign)
                else [node.target]
            )

            value = node.value

            if isinstance(value, ast.Constant) and isinstance(value.value, str):
                for target in targets:
                    if (
                        isinstance(target, ast.Name)
                        and credential_pattern.search(target.id)
                        and value.value.strip()
                    ):
                        findings.append({
                            "type": "Possible Hardcoded Credential",
                            "severity": "High",
                            "line": node.lineno,
                            "message": f"Variable '{target.id}' contains a hardcoded string. Use a secure environment variable or secret manager instead."
                        })

    # Unused import checks
    for name, line in imported_names.items():
        if name not in used_names:
            findings.append({
                "type": "Unused Import",
                "severity": "Low",
                "line": line,
                "message": f"The imported name '{name}' does not appear to be used."
            })

    return {
        "language": "python",
        "summary": (
            "Analysis completed. Issues were found."
            if findings
            else "No issues detected by the current checks."
        ),
        "issues_found": len(findings),
        "findings": findings
    }


def analyze_java(source_code: str):
    findings = []
    lines = source_code.splitlines()

    import_pattern = re.compile(
        r"^\s*import\s+(?:static\s+)?([\w.]+)(?:\.\*)?\s*;"
    )

    for line_number, line in enumerate(lines, start=1):
        import_match = import_pattern.match(line)

        if import_match:
            imported_name = import_match.group(1).split(".")[-1]

            if imported_name != "*" and not re.search(
                rf"\b{re.escape(imported_name)}\b",
                "\n".join(lines[line_number:])
            ):
                findings.append({
                    "type": "Unused Import",
                    "severity": "Low",
                    "line": line_number,
                    "message": f"The imported name '{imported_name}' does not appear to be used."
                })

    # Empty catch block
    catch_pattern = re.compile(r"catch\s*\([^)]*\)\s*\{\s*\}")

    for match in catch_pattern.finditer(source_code):
        line_number = source_code.count("\n", 0, match.start()) + 1

        findings.append({
            "type": "Empty Catch Block",
            "severity": "Medium",
            "line": line_number,
            "message": "This catch block is empty. Handle the exception or log the error."
        })

    # Empty if block
    empty_if_pattern = re.compile(r"\bif\s*\([^)]*\)\s*\{\s*\}")

    for match in empty_if_pattern.finditer(source_code):
        line_number = source_code.count("\n", 0, match.start()) + 1

        findings.append({
            "type": "Empty If Block",
            "severity": "Medium",
            "line": line_number,
            "message": "This if block is empty. Add the required logic or remove the block."
        })

    # Possible hardcoded credentials
    credential_pattern = re.compile(
        r"\b(password|passwd|secret|apiKey|api_key|accessToken|authToken)"
        r"\s*=\s*\"([^\"]+)\""
        r"|\b(password|passwd|secret|apiKey|api_key|accessToken|authToken)"
        r"\s*=\s*'([^']+)'",
        re.IGNORECASE
    )

    for match in credential_pattern.finditer(source_code):
        line_number = source_code.count("\n", 0, match.start()) + 1

        findings.append({
            "type": "Possible Hardcoded Credential",
            "severity": "High",
            "line": line_number,
            "message": "A possible hardcoded credential was found. Use a secure environment variable or secret manager instead."
        })

    # Method checks
    method_pattern = re.compile(
    r"^[ \t]*(?:(?:public|private|protected|static|final|"
    r"synchronized|abstract|native|strictfp)\s+)*"
    r"(?:<[^>\n]+>\s+)?"
    r"[\w$<>\[\].?,]+\s+"
    r"([A-Za-z_$][\w$]*)\s*"
    r"\(([^;{}]*)\)\s*"
    r"(?:throws\s+[\w$., ]+)?\s*\{",
    re.MULTILINE
)

    duplicate_method_bodies = {}

    for match in method_pattern.finditer(source_code):
        method_name = match.group(1)
        parameters = match.group(2).strip()
        line_number = source_code.count("\n", 0, match.start()) + 1

        if parameters:
            parameter_count = len(parameters.split(","))

            if parameter_count > 5:
                findings.append({
                    "type": "Too Many Method Arguments",
                    "severity": "Medium",
                    "line": line_number,
                    "message": f"Method '{method_name}' has {parameter_count} parameters. Consider simplifying its parameters."
                })

        opening_brace = source_code.find("{", match.start())
        depth = 0
        closing_brace = None

        for position in range(opening_brace, len(source_code)):
            if source_code[position] == "{":
                depth += 1
            elif source_code[position] == "}":
                depth -= 1

                if depth == 0:
                    closing_brace = position
                    break

        if closing_brace is not None:
            method_body = source_code[opening_brace:closing_brace + 1]
            method_length = method_body.count("\n") + 1

            body_content = re.sub(
                r"/\*.*?\*/|//[^\n]*",
                "",
                method_body[1:-1],
                flags=re.DOTALL
            )
            fingerprint = re.sub(r"\s+", "", body_content)

            if fingerprint and fingerprint in duplicate_method_bodies:
                original_name = duplicate_method_bodies[fingerprint]

                findings.append({
                    "type": "Duplicate Code",
                    "severity": "Medium",
                    "line": line_number,
                    "message": f"Method '{method_name}' has the same code as method '{original_name}'. Consider reusing a shared method."
                })
            elif fingerprint:
                duplicate_method_bodies[fingerprint] = method_name

            # Java cyclomatic complexity estimate
            decision_count = len(re.findall(
                r"\b(if|for|while|catch|case)\b|&&|\|\||\?",
                method_body
            ))

            complexity = 1 + decision_count

            if complexity > 10:
                findings.append({
                    "type": "High Code Complexity",
                    "severity": "Medium",
                    "line": line_number,
                    "message": f"Method '{method_name}' has an estimated cyclomatic complexity of {complexity}. Consider simplifying its decision logic."
                })

            if method_length > 30:
                findings.append({
                    "type": "Long Method",
                    "severity": "Medium",
                    "line": line_number,
                    "message": f"Method '{method_name}' contains approximately {method_length} lines. Consider splitting it into smaller methods."
                })

            nesting_depth = 0
            maximum_depth = 0

            for character in method_body:
                if character == "{":
                    nesting_depth += 1
                    maximum_depth = max(maximum_depth, nesting_depth)
                elif character == "}":
                    nesting_depth -= 1

            if maximum_depth > 4:
                findings.append({
                    "type": "Deeply Nested Code",
                    "severity": "Medium",
                    "line": line_number,
                    "message": f"Method '{method_name}' has deeply nested blocks. Consider simplifying the control flow."
                })

    return {
        "language": "java",
        "summary": (
            "Analysis completed. Issues were found."
            if findings
            else "No issues detected by the current checks."
        ),
        "issues_found": len(findings),
        "findings": findings
    }


def calculate_maintainability_score(findings):
    score = 100

    severity_penalties = {
        "High": 15,
        "Medium": 8,
        "Low": 3
    }

    for finding in findings:
        severity = finding.get("severity", "Low")
        score -= severity_penalties.get(severity, 3)

    return max(0, min(100, score))


def add_fix_suggestions(findings):
    suggestions = {
        "Syntax Error": (
            "Check the reported line for missing brackets, colons, quotes, or invalid syntax.",
            "Correct syntax is required before Python can parse the program."
        ),
        "Unused Import": (
            "Remove the import if it is not needed.",
            "Unused imports make code harder to maintain."
        ),
        "Wildcard Import": (
            "Import only the specific classes or functions you need.",
            "Explicit imports make dependencies easier to understand."
        ),
        "Bare Except": (
            "Catch a specific exception, such as ValueError or TypeError.",
            "Specific exception handling prevents unrelated errors from being hidden."
        ),
        "Silent Exception": (
            "Handle the exception or record it using a logger.",
            "Ignoring exceptions makes problems difficult to diagnose."
        ),
        "Mutable Default Argument": (
            "Use None as the default and create a new list or dictionary inside the function.",
            "Mutable defaults can be shared between function calls."
        ),
        "Too Many Function Arguments": (
            "Group related parameters into a configuration object or smaller functions.",
            "Fewer parameters make functions easier to understand and maintain."
        ),
        "Too Many Method Arguments": (
            "Group related parameters into a configuration object or smaller methods.",
            "Simpler method interfaces are easier to use."
        ),
        "Long Function": (
            "Split the function into smaller functions with clear responsibilities.",
            "Smaller functions are easier to test and maintain."
        ),
        "Long Method": (
            "Split the method into smaller methods with clear responsibilities.",
            "Smaller methods improve readability and maintainability."
        ),
        "Deeply Nested Code": (
            "Use guard clauses or extract nested logic into helper functions.",
            "Reducing nesting makes control flow easier to follow."
        ),
        "High Code Complexity": (
            "Simplify conditional logic and extract complex decisions into helper functions.",
            "Lower complexity makes code easier to test and maintain."
        ),
        "Duplicate Code": (
            "Extract the repeated logic into a shared function or method.",
            "Reusing code reduces duplication and makes future changes easier."
        ),
        "Boolean Comparison": (
            "Use the boolean expression directly instead of comparing it with True or False.",
            "Direct boolean expressions are simpler and more readable."
        ),
        "None Comparison": (
            "Use 'is None' or 'is not None' for None checks.",
            "Identity comparison is the recommended way to check for None."
        ),
        "Unsafe Dynamic Execution": (
            "Avoid eval() and exec() when possible. Use safer parsing or explicit logic.",
            "Dynamic execution can run unintended code."
        ),
        "Debug Print Statement": (
            "Remove temporary print statements or replace them with appropriate logging.",
            "Logging gives developers better control over diagnostic output."
        ),
        "Shell Command Execution": (
            "Prefer subprocess.run() with a list of arguments and avoid shell execution.",
            "Safer subprocess usage reduces command-injection risks."
        ),
        "Duplicate Dictionary Key": (
            "Remove the repeated key or give it a different name.",
            "Repeated dictionary keys can overwrite earlier values."
        ),
        "Possible Hardcoded Credential": (
            "Move the credential into an environment variable or secure secret manager.",
            "Keeping credentials outside source code reduces accidental exposure."
        ),
        "Empty Catch Block": (
            "Handle the exception or log useful information inside the catch block.",
            "Ignoring Java exceptions makes failures harder to investigate."
        ),
        "Empty If Block": (
            "Add the required logic or remove the unnecessary if block.",
            "An empty conditional block does not perform useful work."
        )
    }

    for finding in findings:
        suggestion, explanation = suggestions.get(
            finding.get("type", ""),
            (
                "Review this finding and refactor the affected code.",
                "Improving code quality makes software easier to maintain."
            )
        )

        finding["suggestion"] = suggestion
        finding["explanation"] = explanation

    return findings


def generate_python_fixes(source_code: str, findings: list):
    """Generate fix recommendations without executing or changing submitted code."""
    fixes = []
    lines = source_code.splitlines()

    try:
        ast.parse(source_code)
    except SyntaxError:
        return fixes

    for finding in findings:
        issue_type = finding.get("type", "")
        line = finding.get("line")

        if not isinstance(line, int) or not (1 <= line <= len(lines)):
            continue

        original = lines[line - 1]
        suggestion = None

        if issue_type == "Debug Print Statement":
            suggestion = (
                "Review and remove this print() statement "
                "or replace it with logging."
            )

        elif issue_type == "Boolean Comparison":
            suggestion = (
                "Use the boolean expression directly instead of "
                "comparing with True or False."
            )

        elif issue_type == "None Comparison":
            suggestion = (
                "Use 'is None' or 'is not None' instead of "
                "== None or != None."
            )

        elif issue_type == "Mutable Default Argument":
            suggestion = (
                "Use None as the default, then create a new list "
                "or dictionary inside the function."
            )

        if suggestion:
            fixes.append({
                "type": issue_type,
                "line": line,
                "original_code": original,
                "suggested_fix": suggestion,
                "automatic": False
            })

    return fixes


def analyze_code(language: str, source_code: str):
    language = language.lower()

    if language == "python":
        result = analyze_python(source_code)
        result["findings"] = add_fix_suggestions(result["findings"])
        result["fixes"] = generate_python_fixes(
            source_code,
            result["findings"]
        )

    elif language == "java":
        result = analyze_java(source_code)
        result["findings"] = add_fix_suggestions(result["findings"])
        result["fixes"] = []

    else:
        return {
            "language": language,
            "summary": "Analysis for this language is not implemented yet.",
            "issues_found": 0,
            "findings": [],
            "fixes": [],
            "maintainability_score": 100
        }

    result["maintainability_score"] = calculate_maintainability_score(
        result["findings"]
    )

    return result

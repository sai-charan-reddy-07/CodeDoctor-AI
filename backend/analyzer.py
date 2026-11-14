
import ast


def get_max_nesting_depth(function_node):
    control_nodes = (
        ast.If,
        ast.For,
        ast.AsyncFor,
        ast.While,
        ast.With,
        ast.AsyncWith,
        ast.Try,
        ast.Match
    )

    max_depth = 0

    def visit(node, depth):
        nonlocal max_depth

        if node is not function_node and isinstance(
            node,
            (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)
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

    for node in ast.walk(tree):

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

        elif isinstance(node, ast.Name):
            if isinstance(node.ctx, ast.Load):
                used_names.add(node.id)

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
                node.ops,
                operands,
                operands[1:]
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


def analyze_code(language: str, source_code: str):
    language = language.lower()

    if language == "python":
        return analyze_python(source_code)

    return {
        "language": language,
        "summary": "Analysis for this language is not implemented yet.",
        "issues_found": 0,
        "findings": []
    }

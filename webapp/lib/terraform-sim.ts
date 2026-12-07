/**
 * Stateful Terraform CLI simulator modelled on the KNIGHT terraform/<env>
 * configuration. Pure functions: (state, input) → { state, lines }.
 * Nothing is executed – every response is generated text.
 */

export const RESOURCES = [
  "aws_s3_bucket.app_storage",
  "aws_s3_bucket_public_access_block.app_storage",
  "aws_s3_bucket_server_side_encryption_configuration.app_storage",
  "aws_s3_bucket_versioning.app_storage",
] as const;

export type Env = "stage" | "prod";

export interface SimState {
  env: Env;
  initialized: boolean;
  workspace: string;
  /** resources in state, per workspace */
  states: Record<string, string[]>;
  tainted: string[];
  savedPlan: boolean;
  consoleMode: boolean;
}

export const initialSimState = (env: Env = "stage"): SimState => ({
  env,
  initialized: false,
  workspace: "default",
  states: { default: [] },
  tainted: [],
  savedPlan: false,
  consoleMode: false,
});

export interface SimResult {
  state: SimState;
  lines: string[];
  clear?: boolean;
}

const bucket = (s: SimState) => `knight-raw-${s.env}-storage`;
const current = (s: SimState) => s.states[s.workspace] ?? [];

function withResources(s: SimState, list: string[]): SimState {
  return { ...s, states: { ...s.states, [s.workspace]: list } };
}

const notInit = [
  "╷",
  "│ Error: Backend initialization required, please run \"terraform init\"",
  "│",
  "│ Reason: Initial configuration of the requested backend \"s3\"",
  "╵",
];

function planLines(s: SimState, opts: { replace?: string[] } = {}): { lines: string[]; add: number; destroy: number } {
  const have = current(s);
  const toAdd = RESOURCES.filter((r) => !have.includes(r));
  const replace = [...new Set([...(opts.replace ?? []), ...s.tainted])].filter((r) => have.includes(r));
  if (toAdd.length === 0 && replace.length === 0) {
    return {
      lines: [
        `aws_s3_bucket.app_storage: Refreshing state... [id=${bucket(s)}]`,
        "",
        "No changes. Your infrastructure matches the configuration.",
        "",
        "Terraform has compared your real infrastructure against your configuration",
        "and found no differences, so no changes are needed.",
      ],
      add: 0,
      destroy: 0,
    };
  }
  const lines = [
    "Terraform used the selected providers to generate the following execution",
    "plan. Resource actions are indicated with the following symbols:",
    ...(toAdd.length ? ["  + create"] : []),
    ...(replace.length ? ["-/+ destroy and then create replacement"] : []),
    "",
    "Terraform will perform the following actions:",
    "",
  ];
  for (const r of toAdd) {
    lines.push(`  # ${r} will be created`);
    if (r === "aws_s3_bucket.app_storage") {
      lines.push(
        `  + resource "aws_s3_bucket" "app_storage" {`,
        `      + bucket        = "${bucket(s)}"`,
        `      + arn           = (known after apply)`,
        `      + tags          = {`,
        `          + "Environment" = "${s.env}"`,
        `          + "ManagedBy"   = "terraform"`,
        `          + "Project"     = "knight"`,
        `        }`,
        `    }`,
      );
    }
    lines.push("");
  }
  for (const r of replace) {
    lines.push(`  # ${r} will be replaced, as requested`, `-/+ resource "${r.split(".")[0]}" "app_storage" {`, `      ~ id = "${bucket(s)}" -> (known after apply)`, "    }", "");
  }
  const add = toAdd.length + replace.length;
  lines.push(`Plan: ${add} to add, 0 to change, ${replace.length} to destroy.`);
  if (toAdd.includes("aws_s3_bucket.app_storage")) {
    lines.push("", "Changes to Outputs:", "  + bucket_arn = (known after apply)", "  + bucket_id  = (known after apply)");
  }
  return { lines, add, destroy: replace.length };
}

const HELP = [
  "KNIGHT Terraform simulator – supported commands:",
  "  terraform init | fmt | validate | plan | apply | destroy",
  "  terraform show | output | state list | state show <addr> | state rm <addr>",
  "  terraform import <addr> <id> | providers | graph | version",
  "  terraform workspace list|new|select|show|delete <name>",
  "  terraform console            (then type expressions, 'exit' to leave)",
  "  terraform taint|untaint <addr>   ·   terraform plan|apply -replace=<addr>",
  "  clear · help",
  "",
  "Flags such as -auto-approve, -out=tfplan, -check, -recursive, -json are understood.",
];

function evalConsole(s: SimState, expr: string): string {
  const e = expr.trim();
  const vars: Record<string, string> = { "var.project": '"knight"', "var.environment": `"${s.env}"`, "var.aws_region": '"us-east-1"' };
  if (vars[e]) return vars[e];
  if (/^"\$\{var\.project\}-raw-\$\{var\.environment\}-storage"$/.test(e)) return `"${bucket(s)}"`;
  if (e === "upper(var.project)") return '"KNIGHT"';
  if (e === 'format("%s-%s", var.project, var.environment)') return `"knight-${s.env}"`;
  if (e === "length(var.project)") return "6";
  if (/^aws_s3_bucket\.app_storage\.(id|bucket|arn)$/.test(e)) {
    if (!current(s).includes("aws_s3_bucket.app_storage")) return "(known after apply)";
    return e.endsWith("arn") ? `"arn:aws:s3:::${bucket(s)}"` : `"${bucket(s)}"`;
  }
  if (/^\d+\s*[+\-*/]\s*\d+$/.test(e)) {
    const [a, op, b] = e.split(/\s*([+\-*/])\s*/);
    const x = Number(a);
    const y = Number(b);
    const v = op === "+" ? x + y : op === "-" ? x - y : op === "*" ? x * y : y === 0 ? NaN : x / y;
    return String(v);
  }
  return `(simulator) expression not modelled. Try: var.project, upper(var.project), "\${var.project}-raw-\${var.environment}-storage", aws_s3_bucket.app_storage.arn`;
}

export function runCommand(state: SimState, raw: string): SimResult {
  const input = raw.trim();
  if (!input) return { state, lines: [] };

  if (state.consoleMode) {
    if (input === "exit" || input === "quit") return { state: { ...state, consoleMode: false }, lines: [] };
    return { state, lines: [evalConsole(state, input)] };
  }

  if (input === "clear" || input === "cls") return { state, lines: [], clear: true };
  if (input === "help" || input === "terraform" || input === "terraform -help" || input === "terraform --help") return { state, lines: HELP };

  // echo '<expr>' | terraform console
  const piped = /^echo\s+(['"])(.*)\1\s*\|\s*terraform console$/.exec(input);
  if (piped) return { state, lines: [evalConsole(state, piped[2])] };

  const parts = input.split(/\s+/);
  if (parts[0] !== "terraform") {
    return { state, lines: [`${parts[0]}: command not found in the simulator. Type 'help' for supported terraform commands.`] };
  }
  const sub = parts[1];
  const args = parts.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith("-")));
  const positional = args.filter((a) => !a.startsWith("-"));
  const replaceArg = args.find((a) => a.startsWith("-replace="))?.slice("-replace=".length);

  const needInit = ["validate", "plan", "apply", "destroy", "import", "providers", "graph", "console", "output", "show", "state", "taint", "untaint"];
  if (needInit.includes(sub) && !state.initialized && sub !== "providers" && sub !== "graph") {
    if (sub === "validate") {
      return {
        state,
        lines: ["╷", "│ Error: Missing required provider", "│", "│ This configuration requires provider registry.terraform.io/hashicorp/aws,", "│ but that provider isn't available. You may be able to install it", "│ automatically by running:", "│   terraform init", "╵"],
      };
    }
    return { state, lines: notInit };
  }

  switch (sub) {
    case "version":
    case "-version":
      return { state, lines: ["Terraform v1.9.8", "on linux_amd64", state.initialized ? "+ provider registry.terraform.io/hashicorp/aws v5.100.0" : ""].filter(Boolean) };

    case "init": {
      const lines = [
        "Initializing the backend...",
        ...(flags.has("-backend=false")
          ? []
          : [
              "",
              `Successfully configured the backend "s3"! Terraform will automatically`,
              "use this backend unless the backend configuration changes.",
              `  bucket = "knight-tfstate-${state.env}-manual"   key = "${state.env}/s3-bucket/terraform.tfstate"`,
            ]),
        "",
        "Initializing provider plugins...",
        ...(state.initialized && !flags.has("-upgrade")
          ? ["- Reusing previous version of hashicorp/aws from the dependency lock file", "- Using previously-installed hashicorp/aws v5.100.0"]
          : ['- Finding hashicorp/aws versions matching "~> 5.0"...', "- Installing hashicorp/aws v5.100.0...", "- Installed hashicorp/aws v5.100.0 (signed by HashiCorp)"]),
        "",
        "Terraform has been successfully initialized!",
      ];
      return { state: { ...state, initialized: true }, lines };
    }

    case "fmt":
      if (flags.has("-check")) return { state, lines: ["(no output – all files are canonically formatted; exit code 0)"] };
      if (flags.has("-diff")) return { state, lines: ["(no differences)"] };
      return { state, lines: ["(no files changed – KNIGHT's configuration is already formatted)"] };

    case "validate":
      if (flags.has("-json")) return { state, lines: ['{', '  "format_version": "1.0",', '  "valid": true,', '  "error_count": 0,', '  "warning_count": 0,', '  "diagnostics": []', '}'] };
      return { state, lines: ["Success! The configuration is valid."] };

    case "plan": {
      const { lines } = planLines(state, { replace: replaceArg ? [replaceArg] : [] });
      const out = args.find((a) => a.startsWith("-out="));
      const extra = out ? ["", "─────────────────────────────────────────────", `Saved the plan to: ${out.slice(5)}`, "", "To perform exactly these actions, run the following command to apply:", `    terraform apply "${out.slice(5)}"`] : ["", "Note: You didn't use the -out option to save this plan, so Terraform can't", 'guarantee to take exactly these actions if you run "terraform apply" now.'];
      return { state: { ...state, savedPlan: !!out }, lines: [...lines, ...extra] };
    }

    case "apply": {
      const usingPlan = positional[0] === "tfplan" || positional[0] === '"tfplan"';
      if (usingPlan && !state.savedPlan) return { state, lines: ["╷", '│ Error: Failed to load "tfplan" as a plan file', "│ open tfplan: no such file or directory", "╵"] };
      const replace = [...new Set([...(replaceArg ? [replaceArg] : []), ...state.tainted])].filter((r) => current(state).includes(r));
      const toAdd = RESOURCES.filter((r) => !current(state).includes(r));
      if (toAdd.length === 0 && replace.length === 0) {
        return { state, lines: ["No changes. Your infrastructure matches the configuration.", "", "Apply complete! Resources: 0 added, 0 changed, 0 destroyed."] };
      }
      const pre = usingPlan || flags.has("-auto-approve") ? [] : [...planLines(state, { replace }).lines, "", "Do you want to perform these actions?", "  Enter a value: yes   (auto-confirmed by the simulator)", ""];
      const lines = [...pre];
      for (const r of replace) lines.push(`${r}: Destroying... [id=${bucket(state)}]`, `${r}: Destruction complete after 1s`);
      for (const r of toAdd) lines.push(`${r}: Creating...`);
      for (const r of [...toAdd, ...replace]) lines.push(`${r}: Creation complete after ${r.includes("versioning") ? 2 : 1}s${r === "aws_s3_bucket.app_storage" ? ` [id=${bucket(state)}]` : ""}`);
      lines.push("", `Apply complete! Resources: ${toAdd.length + replace.length} added, 0 changed, ${replace.length} destroyed.`, "", "Outputs:", "", `bucket_arn = "arn:aws:s3:::${bucket(state)}"`, `bucket_id = "${bucket(state)}"`);
      return { state: { ...withResources(state, [...RESOURCES]), tainted: [], savedPlan: false }, lines };
    }

    case "destroy": {
      const have = current(state);
      if (have.length === 0) return { state, lines: ["No changes. No objects need to be destroyed.", "", "Destroy complete! Resources: 0 destroyed."] };
      const pre = flags.has("-auto-approve") ? [] : [`Plan: 0 to add, 0 to change, ${have.length} to destroy.`, "", "Do you really want to destroy all resources?", "  Enter a value: yes   (auto-confirmed by the simulator)", ""];
      // dependents first, the bucket last (it is referenced by the other three)
      const order = [...have.filter((r) => r !== "aws_s3_bucket.app_storage"), ...have.filter((r) => r === "aws_s3_bucket.app_storage")];
      const lines = [...pre];
      for (const r of order) lines.push(`${r}: Destroying... [id=${bucket(state)}]`, `${r}: Destruction complete after 1s`);
      lines.push("", `Destroy complete! Resources: ${have.length} destroyed.`);
      return { state: { ...withResources(state, []), tainted: [] }, lines };
    }

    case "show": {
      const have = current(state);
      if (positional[0] === "tfplan") {
        if (!state.savedPlan) return { state, lines: ["╷", "│ Error: Failed to read the given file as a state or plan file", "╵"] };
        if (flags.has("-json")) return { state, lines: ['{"format_version":"1.2","terraform_version":"1.9.8","resource_changes":[{"address":"aws_s3_bucket.app_storage","type":"aws_s3_bucket","change":{"actions":["create"],"after":{"bucket":"' + bucket(state) + '","tags":{"Environment":"' + state.env + '","ManagedBy":"terraform","Project":"knight"}}}}, …]}'] };
        return { state, lines: planLines(state).lines };
      }
      if (have.length === 0) return { state, lines: ["No state."] };
      return {
        state,
        lines: [
          "# aws_s3_bucket.app_storage:",
          'resource "aws_s3_bucket" "app_storage" {',
          `    arn    = "arn:aws:s3:::${bucket(state)}"`,
          `    bucket = "${bucket(state)}"`,
          `    id     = "${bucket(state)}"`,
          `    tags   = { "Environment" = "${state.env}", "ManagedBy" = "terraform", "Project" = "knight" }`,
          "}",
          "",
          ...(have.includes("aws_s3_bucket_versioning.app_storage") ? ["# aws_s3_bucket_versioning.app_storage:", "    versioning_configuration { status = \"Enabled\" }", ""] : []),
          ...(have.includes("aws_s3_bucket_server_side_encryption_configuration.app_storage") ? ["# aws_s3_bucket_server_side_encryption_configuration.app_storage:", '    sse_algorithm = "AES256"', ""] : []),
          ...(have.includes("aws_s3_bucket_public_access_block.app_storage") ? ["# aws_s3_bucket_public_access_block.app_storage:", "    block_public_acls = true   block_public_policy = true", "    ignore_public_acls = true  restrict_public_buckets = true"] : []),
        ],
      };
    }

    case "output": {
      if (!current(state).includes("aws_s3_bucket.app_storage")) {
        return { state, lines: ["╷", "│ Warning: No outputs found", "│", "│ The state file either has no outputs defined, or all the defined outputs", "│ are empty. Run terraform apply first.", "╵"] };
      }
      const name = positional[0];
      if (flags.has("-json")) return { state, lines: ["{", `  "bucket_arn": { "sensitive": false, "type": "string", "value": "arn:aws:s3:::${bucket(state)}" },`, `  "bucket_id": { "sensitive": false, "type": "string", "value": "${bucket(state)}" }`, "}"] };
      if (name === "bucket_id") return { state, lines: [flags.has("-raw") ? bucket(state) : `"${bucket(state)}"`] };
      if (name === "bucket_arn") return { state, lines: [flags.has("-raw") ? `arn:aws:s3:::${bucket(state)}` : `"arn:aws:s3:::${bucket(state)}"`] };
      if (name) return { state, lines: ["╷", `│ Error: Output "${name}" not found`, "╵"] };
      return { state, lines: [`bucket_arn = "arn:aws:s3:::${bucket(state)}"`, `bucket_id = "${bucket(state)}"`] };
    }

    case "state": {
      const action = positional[0];
      const addr = positional[1];
      const have = current(state);
      if (action === "list") return { state, lines: have.length ? [...have].sort() : ["(empty – no resources in state for workspace \"" + state.workspace + "\")"] };
      if (action === "show") {
        if (!addr || !have.includes(addr)) return { state, lines: ["╷", `│ Error: No instance found for the given address: ${addr ?? "<missing>"}`, "╵"] };
        return { state, lines: [`# ${addr}:`, `resource "${addr.split(".")[0]}" "app_storage" {`, `    id = "${bucket(state)}"`, "    ...", "}"] };
      }
      if (action === "rm") {
        if (!addr || !have.includes(addr)) return { state, lines: ["╷", `│ Error: Invalid target address ${addr ?? ""}`, "╵"] };
        return { state: withResources(state, have.filter((r) => r !== addr)), lines: [`Removed ${addr}`, "Successfully removed 1 resource instance(s).", "(The real bucket still exists – Terraform simply stopped tracking it.)"] };
      }
      if (action === "pull") return { state, lines: ['{', '  "version": 4,', '  "terraform_version": "1.9.8",', `  "serial": ${have.length + 1},`, `  "resources": [ …${have.length} resource(s)… ]`, "}"] };
      return { state, lines: ["Usage: terraform state <list|show|rm|pull> [address]"] };
    }

    case "import": {
      const [addr, id] = positional;
      if (!addr || !id) return { state, lines: ["Usage: terraform import ADDRESS ID", `Example: terraform import aws_s3_bucket.app_storage ${bucket(state)}`] };
      if (!(RESOURCES as readonly string[]).includes(addr)) return { state, lines: ["╷", `│ Error: resource address "${addr}" does not exist in the configuration.`, "╵"] };
      if (current(state).includes(addr)) return { state, lines: ["╷", "│ Error: Resource already managed by Terraform", "│", `│ Terraform is already managing a remote object for ${addr}.`, "╵"] };
      return {
        state: withResources(state, [...current(state), addr]),
        lines: [`${addr}: Importing from ID "${id}"...`, `${addr}: Import prepared!`, `${addr}: Refreshing state... [id=${id}]`, "", "Import successful!", "", "The resources that were imported are shown above. These resources are now in", "your Terraform state and will henceforth be managed by Terraform."],
      };
    }

    case "providers":
      return { state, lines: ["", "Providers required by configuration:", ".", "└── provider[registry.terraform.io/hashicorp/aws] ~> 5.0", "", ...(current(state).length ? ["Providers required by state:", "", "    provider[registry.terraform.io/hashicorp/aws]"] : [])] };

    case "graph":
      return {
        state,
        lines: [
          "digraph G {",
          '  rankdir = "RL";',
          '  node [shape = rect, fontname = "sans-serif"];',
          '  "aws_s3_bucket.app_storage" [label="aws_s3_bucket.app_storage"];',
          '  "aws_s3_bucket_public_access_block.app_storage" -> "aws_s3_bucket.app_storage";',
          '  "aws_s3_bucket_server_side_encryption_configuration.app_storage" -> "aws_s3_bucket.app_storage";',
          '  "aws_s3_bucket_versioning.app_storage" -> "aws_s3_bucket.app_storage";',
          "}",
        ],
      };

    case "workspace": {
      const action = positional[0];
      const name = positional[1];
      const names = Object.keys(state.states);
      if (!action || action === "list") return { state, lines: names.map((n) => (n === state.workspace ? `* ${n}` : `  ${n}`)) };
      if (action === "show") return { state, lines: [state.workspace] };
      if (action === "new") {
        if (!name) return { state, lines: ["Usage: terraform workspace new NAME"] };
        if (names.includes(name)) return { state, lines: [`Workspace "${name}" already exists`] };
        return { state: { ...state, workspace: name, states: { ...state.states, [name]: [] } }, lines: [`Created and switched to workspace "${name}"!`, "", "You're now on a new, empty workspace. Workspaces isolate their state,", "so if you run \"terraform plan\" Terraform will not see any existing state", "for this configuration."] };
      }
      if (action === "select") {
        if (!name || !names.includes(name)) return { state, lines: ["╷", `│ Error: Workspace "${name ?? ""}" doesn't exist.`, "╵"] };
        return { state: { ...state, workspace: name }, lines: [`Switched to workspace "${name}".`] };
      }
      if (action === "delete") {
        if (!name || !names.includes(name)) return { state, lines: [`Workspace "${name ?? ""}" doesn't exist.`] };
        if (name === "default") return { state, lines: ["╷", "│ Error: can't delete default state", "╵"] };
        if (name === state.workspace) return { state, lines: ["╷", `│ Error: Workspace "${name}" is your active workspace`, "╵"] };
        if ((state.states[name] ?? []).length > 0 && !flags.has("-force")) return { state, lines: ["╷", `│ Error: Workspace is not empty – destroy resources first or use -force`, "╵"] };
        const next = { ...state.states };
        delete next[name];
        return { state: { ...state, states: next }, lines: [`Deleted workspace "${name}"!`] };
      }
      return { state, lines: ["Usage: terraform workspace <list|new|select|show|delete> [NAME]"] };
    }

    case "console":
      return { state: { ...state, consoleMode: true }, lines: ["(console mode – type an expression such as var.project or upper(var.project); 'exit' to leave)"] };

    case "taint": {
      const addr = positional[0];
      if (!addr || !current(state).includes(addr)) return { state, lines: ["╷", `│ Error: No such resource instance: ${addr ?? "<missing>"}`, "╵"] };
      return { state: { ...state, tainted: [...new Set([...state.tainted, addr])] }, lines: [`Resource instance ${addr} has been marked as tainted.`, "", "Warning: 'terraform taint' is deprecated – prefer 'terraform apply -replace=ADDRESS'."] };
    }

    case "untaint": {
      const addr = positional[0];
      if (!addr || !state.tainted.includes(addr)) return { state, lines: [`Resource instance ${addr ?? ""} is not tainted.`] };
      return { state: { ...state, tainted: state.tainted.filter((t) => t !== addr) }, lines: [`Resource instance ${addr} has been successfully untainted.`] };
    }

    default:
      return { state, lines: [`Terraform has no command named "${sub}".`, "", "To see all of Terraform's top-level commands, run:", "  terraform -help"] };
  }
}

export const COMPLETIONS = [
  "terraform init",
  "terraform init -upgrade",
  "terraform init -reconfigure",
  "terraform fmt -check -recursive",
  "terraform validate",
  "terraform validate -json",
  "terraform plan",
  "terraform plan -out=tfplan",
  "terraform apply",
  "terraform apply tfplan",
  "terraform apply -auto-approve",
  "terraform destroy",
  "terraform destroy -auto-approve",
  "terraform show",
  "terraform show -json tfplan",
  "terraform output",
  "terraform output -raw bucket_id",
  "terraform output -json",
  "terraform state list",
  "terraform state show aws_s3_bucket.app_storage",
  "terraform state rm aws_s3_bucket.app_storage",
  "terraform import aws_s3_bucket.app_storage knight-raw-stage-storage",
  "terraform providers",
  "terraform graph",
  "terraform workspace list",
  "terraform workspace new feature-x",
  "terraform workspace select default",
  "terraform workspace show",
  "terraform console",
  "terraform taint aws_s3_bucket_versioning.app_storage",
  "terraform plan -replace=aws_s3_bucket_versioning.app_storage",
  "terraform version",
  "help",
  "clear",
];

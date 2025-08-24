# SCU Research Repository - Branch Cleanup Strategy

## Executive Summary
- **Total Branches**: 211 remote branches
- **Estimated Cleanup**: ~150 branches (71% reduction)
- **Target Remaining**: ~60 active branches
- **Repository Size Reduction**: Estimated 40-60% reduction in `.git` folder size

## Branch Categorization Analysis

### HIGH SAFETY DELETION (Estimated: 95 branches)
These branches can be safely deleted with minimal verification:

#### 1. Automated Codex Branches (37 branches)
All `codex/*` and `*-codex/*` branches are AI-generated experimental code:
```bash
# List all codex branches
git branch -r | grep -E "(codex|.*-codex)" | wc -l  # Result: 37
```

#### 2. Hotfix and Temporary Branches (36 branches)
Old hotfixes, migrations, and temporary branches:
```bash
# Hotfix patterns
git branch -r | grep -E "(hotfix|migration|temp-|test-|experimental|fix-|emergency-)"
```

#### 3. Superseded Documentation Branches (22 branches)
Multiple doc branches with overlapping purposes:
```bash
# Doc branch patterns  
git branch -r | grep -E "(doc-|docs-)" | grep -v "docs-site"
```

### MEDIUM SAFETY DELETION (Estimated: 55 branches)
Require verification before deletion:

#### 1. Old Feature Branches (18 branches)
Features that may have been completed or superseded:
- `feat/apply-baseline-multipliers` (May 26)
- `feat/empirical-bootstrap` (May 26)  
- `feat/bootstrap-linpack` (May 26)
- `feature/energy-scu` (May 22)
- `feature/ci_polish_v1`
- `feature/disable-bigquery-gate`

#### 2. Experimental Branches (15 branches)
Research experiments that may be concluded:
- `exp/20250517-ia1` (oldest branch - May 11)
- Various `exp/*` and `experiment/*` branches

#### 3. Version/Release Branches (22 branches)
Old version branches and release candidates:
- `pr/v2.2-finalise`
- `v1.1/*` branches
- `release/*` branches

### PRESERVE (Estimated: 61 branches)
Must keep these branches:

#### 1. Core Branches (5 branches)
- `master` (main branch)
- `main` (secondary main)
- `feat/scu-explorer-frontend` (current active feature)
- `docs-site` (current docs)
- `compose-api-add` (recent API work)

#### 2. Recent Active Work (25 branches - last 30 days)
Recent development with commits after July 1, 2025:
- `oracle-merge-final`
- `sim-adv-exchange-wire`
- `sec-1-sbom-security-gate`
- `px-1-data-processing`
- `sim-2-kpi-emitter`
- `orc-02-medianiser-clean`
- `feat/oracle-adr-clean-v2`

#### 3. Infrastructure Branches (31 branches)
CI/CD, deployment, and infrastructure:
- Monitoring branches
- Deployment configurations
- Security gates
- Performance testing

## Batch Deletion Commands

### Phase 1: HIGH SAFETY - Automated/Generated Branches (37 branches)

```bash
#!/bin/bash
# Delete all codex branches (AI-generated experimental code)
echo "=== PHASE 1: Deleting Codex Branches ==="
git branch -r | grep -E "(codex|.*-codex)" | sed 's|origin/||' | while read branch; do
    echo "Deleting: $branch"
    git push origin --delete "$branch"
done

# Verification
echo "Remaining codex branches:"
git branch -r | grep -E "(codex|.*-codex)" | wc -l
```

### Phase 2: HIGH SAFETY - Old Hotfixes and Temporaries (36 branches)

```bash
#!/bin/bash
# Delete old hotfix, migration, and temporary branches
echo "=== PHASE 2: Deleting Hotfix/Temporary Branches ==="

# Specific old hotfixes (older than July 2025)
HOTFIX_BRANCHES=(
    "hotfix/hf-2-tests"
    "hotfix/hf-3-paper" 
    "hotfix/hf-4-guard-v2"
    "emergency-hotfix/guard-runner-fix"
    "minimal-guard-fix"
    "fix-lp-lean-manifest"
    "fix-ts-test-failures"
    "hotfix/audit-green-final"
)

for branch in "${HOTFIX_BRANCHES[@]}"; do
    echo "Deleting: $branch"
    git push origin --delete "$branch"
done

# Delete migration and temp branches
git branch -r | grep -E "(migration|temp-|test-.*old)" | sed 's|origin/||' | while read branch; do
    echo "Deleting: $branch"
    git push origin --delete "$branch"
done
```

### Phase 3: MEDIUM SAFETY - Old Features (Requires Verification)

```bash
#!/bin/bash
# CAUTION: Verify these branches before deletion
echo "=== PHASE 3: Old Feature Branches (VERIFY FIRST) ==="

OLD_FEATURES=(
    "feat/apply-baseline-multipliers"
    "feat/empirical-bootstrap"
    "feat/bootstrap-linpack" 
    "feature/energy-scu"
    "feature/ci_polish_v1"
    "feature/disable-bigquery-gate"
    "feature/ex-103-calibration"
    "feat/auto-constants"
    "feat/v1.1_calculator"
)

echo "These branches will be deleted (REVIEW FIRST):"
for branch in "${OLD_FEATURES[@]}"; do
    echo "  - $branch ($(git log -1 --format='%ci' origin/$branch 2>/dev/null || echo 'NOT FOUND'))"
done

read -p "Continue with deletion? (y/N): " confirm
if [[ $confirm == [yY] ]]; then
    for branch in "${OLD_FEATURES[@]}"; do
        echo "Deleting: $branch"
        git push origin --delete "$branch" 2>/dev/null || echo "Branch $branch not found"
    done
fi
```

### Phase 4: MEDIUM SAFETY - Documentation Cleanup

```bash
#!/bin/bash
echo "=== PHASE 4: Documentation Branch Cleanup ==="

# Keep docs-site, delete others
DOC_BRANCHES_TO_DELETE=(
    "doc-02-adr"
    "doc-02-adr-clean"
    "docs/roadmap-and-depgraph"
    "docs-clean-2025-07-27"
)

for branch in "${DOC_BRANCHES_TO_DELETE[@]}"; do
    echo "Deleting: $branch"
    git push origin --delete "$branch" 2>/dev/null || echo "Branch $branch not found"
done
```

## Verification Steps

### Pre-Deletion Verification

```bash
#!/bin/bash
echo "=== PRE-DELETION VERIFICATION ==="

# 1. Check for active PRs
echo "Checking for active PRs..."
gh pr list --state open

# 2. Check recent commits on branches to delete
echo "Checking recent activity on target branches..."
git for-each-ref --format='%(refname:short) %(committerdate:relative)' refs/remotes/origin | grep -E "(codex|hotfix|migration)" | head -10

# 3. Verify no local tracking branches
echo "Checking local tracking branches..."
git branch -vv | grep -E "(codex|hotfix|migration)"

# 4. Check for important tags
echo "Checking for tagged commits..."
git tag --contains $(git merge-base master origin/feat/scu-explorer-frontend)
```

### Post-Deletion Verification

```bash
#!/bin/bash
echo "=== POST-DELETION VERIFICATION ==="

# 1. Count remaining branches
echo "Remaining branch count:"
git branch -r | wc -l

# 2. Verify core branches intact
echo "Core branches status:"
CORE_BRANCHES=("master" "main" "feat/scu-explorer-frontend" "docs-site")
for branch in "${CORE_BRANCHES[@]}"; do
    if git show-ref --quiet refs/remotes/origin/$branch; then
        echo "  ✓ $branch exists"
    else
        echo "  ✗ $branch MISSING"
    fi
done

# 3. Clean up local tracking branches
echo "Cleaning up local refs..."
git remote prune origin

# 4. Repository size check
echo "Repository size after cleanup:"
du -sh .git/
```

## Safety Measures

### 1. Backup Strategy
```bash
# Create backup of all branch refs before cleanup
git show-ref > branch_backup_$(date +%Y%m%d_%H%M%S).txt

# Create archive of branches to delete
mkdir -p branch_archives
git branch -r | grep -E "(codex|hotfix|migration)" | while read branch; do
    branch_name=$(echo $branch | sed 's|origin/||')
    git archive --format=tar.gz --prefix="$branch_name/" "$branch" > "branch_archives/${branch_name//\//_}.tar.gz"
done
```

### 2. Recovery Commands
```bash
# If accidental deletion occurs, recover from backup:
# 1. Find the branch in backup file
grep "branch_name" branch_backup_*.txt

# 2. Restore from commit hash
git push origin <commit_hash>:refs/heads/branch_name
```

## Expected Results

### Repository Metrics After Cleanup
- **Branches**: 211 → ~60 (71% reduction)
- **Storage**: Estimated 40-60% reduction in `.git` folder
- **Performance**: Faster `git fetch`, `git branch -r`, and repository operations
- **Maintenance**: Easier navigation and branch management

### Preserved Branch Categories
1. **Core Development** (5 branches): master, main, active features
2. **Recent Work** (25 branches): Last 30 days activity  
3. **Infrastructure** (30 branches): CI/CD, monitoring, security

### Risk Assessment
- **High Safety Deletions**: 95 branches - Very low risk
- **Medium Safety Deletions**: 55 branches - Low risk with verification
- **Total Risk**: Minimal with proper verification and backup procedures

## Implementation Timeline

1. **Day 1**: Execute Phase 1 (Codex branches) - 37 deletions
2. **Day 2**: Execute Phase 2 (Hotfixes/Temp) - 36 deletions  
3. **Day 3-4**: Review and execute Phase 3 (Old Features) - 18 deletions
4. **Day 5**: Execute Phase 4 (Documentation) - 4 deletions
5. **Day 6**: Final verification and cleanup

**Total Estimated Cleanup: 95-150 branches over 1 week**
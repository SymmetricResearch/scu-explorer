#!/bin/bash
# Phase 3: MEDIUM SAFETY - Delete Old Feature Branches
# Requires verification - these may contain important work

set -e

echo "=== SCU BRANCH CLEANUP: PHASE 3 - OLD FEATURE BRANCHES ==="
echo "⚠️  CAUTION: These branches may contain important work"
echo "    Review each branch before confirming deletion"
echo

# Define old feature branches (based on analysis)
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
    "feature/exp_A_framework"
    "feat/hot-reload-core"
    "feat/hot-reload-ops"
    "feat/s1-hardware-routing"
    "feat/temporal-router-v2"
)

# Check current branch count
INITIAL_COUNT=$(git branch -r | wc -l)
echo "Initial remote branch count: $INITIAL_COUNT"

echo
echo "=== BRANCH ANALYSIS ==="
echo "Analyzing old feature branches for deletion:"
echo

EXISTING_BRANCHES=()
for branch in "${OLD_FEATURES[@]}"; do
    if git show-ref --quiet refs/remotes/origin/$branch; then
        LAST_COMMIT=$(git log -1 --format='%ci %s' origin/$branch 2>/dev/null | head -c 80)
        echo "📋 $branch"
        echo "   Last: $LAST_COMMIT"
        
        # Check if merged into master
        if git merge-base --is-ancestor origin/$branch origin/master 2>/dev/null; then
            echo "   Status: ✓ MERGED into master (safe to delete)"
        else
            echo "   Status: ⚠️  NOT merged - may contain unique work"
        fi
        
        # Show commit count
        COMMIT_COUNT=$(git rev-list --count origin/master..origin/$branch 2>/dev/null || echo "0")
        echo "   Unique commits: $COMMIT_COUNT"
        echo
        
        EXISTING_BRANCHES+=("$branch")
    else
        echo "❌ $branch (not found - already deleted)"
        echo
    fi
done

if [ ${#EXISTING_BRANCHES[@]} -eq 0 ]; then
    echo "No old feature branches found to delete."
    exit 0
fi

echo "=== DELETION CONFIRMATION ==="
echo "Found ${#EXISTING_BRANCHES[@]} old feature branches"
echo
echo "⚠️  IMPORTANT SAFETY CHECKS:"
echo "1. Review the analysis above"
echo "2. Branches marked 'NOT merged' may contain important work"
echo "3. Check with team before deleting branches with unique commits"
echo "4. A backup will be created before deletion"
echo

read -p "Have you reviewed all branches above? (y/N): " reviewed
if [[ $reviewed != [yY] ]]; then
    echo "Please review the branches and run again."
    exit 0
fi

read -p "Continue with deletion of ${#EXISTING_BRANCHES[@]} feature branches? (y/N): " confirm
if [[ $confirm != [yY] ]]; then
    echo "Aborted - wise choice for careful review!"
    exit 0
fi

# Create backup before deletion
echo "Creating backup..."
BACKUP_FILE="feature_backup_$(date +%Y%m%d_%H%M%S).txt"
git show-ref > "$BACKUP_FILE"

# Archive branches before deletion
echo "Creating archives of branches..."
mkdir -p branch_archives
for branch in "${EXISTING_BRANCHES[@]}"; do
    archive_name="${branch//\//_}.tar.gz"
    echo "Archiving $branch -> branch_archives/$archive_name"
    git archive --format=tar.gz --prefix="$branch/" "origin/$branch" > "branch_archives/$archive_name" 2>/dev/null || echo "  Failed to archive $branch"
done

# Delete branches
echo
echo "Deleting feature branches..."
DELETED=0
for branch in "${EXISTING_BRANCHES[@]}"; do
    echo "Deleting: $branch"
    if git push origin --delete "$branch" 2>/dev/null; then
        echo "  ✓ Deleted successfully"
        DELETED=$((DELETED + 1))
    else
        echo "  ✗ Failed to delete"
    fi
done

# Clean up local refs
echo "Cleaning up local refs..."
git remote prune origin

# Final verification
FINAL_COUNT=$(git branch -r | wc -l)

echo
echo "=== CLEANUP COMPLETE ==="
echo "Initial branches: $INITIAL_COUNT"
echo "Final branches: $FINAL_COUNT"
echo "Branches deleted: $DELETED"
echo "Backup created: $BACKUP_FILE"
echo "Archives created: branch_archives/"

echo
echo "Remaining feature branches:"
git branch -r | grep -E "origin/feat|origin/feature" | grep -v "feat/scu-explorer-frontend" | sed 's/^  //' || echo "  (none found)"
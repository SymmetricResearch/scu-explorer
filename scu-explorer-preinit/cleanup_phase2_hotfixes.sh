#!/bin/bash
# Phase 2: HIGH SAFETY - Delete Old Hotfixes and Temporary Branches
# These are superseded hotfixes and temporary branches safe to delete

set -e

echo "=== SCU BRANCH CLEANUP: PHASE 2 - HOTFIX/TEMPORARY BRANCHES ==="
echo "Targeting old hotfix, migration, and temporary branches"
echo

# Define branches to delete (verified as safe)
OLD_HOTFIXES=(
    "hotfix/hf-2-tests"
    "hotfix/hf-3-paper"
    "hotfix/hf-4-guard-v2"
    "emergency-hotfix/guard-runner-fix"
    "minimal-guard-fix"
    "fix-lp-lean-manifest"
    "fix-ts-test-failures"
    "hotfix/audit-green-final"
)

# Check current branch count
INITIAL_COUNT=$(git branch -r | wc -l)
echo "Initial remote branch count: $INITIAL_COUNT"

# Show branches to be deleted
echo "Specific hotfix branches to delete:"
for branch in "${OLD_HOTFIXES[@]}"; do
    if git show-ref --quiet refs/remotes/origin/$branch; then
        LAST_COMMIT=$(git log -1 --format='%ci' origin/$branch 2>/dev/null || echo 'unknown')
        echo "  - $branch (last commit: $LAST_COMMIT)"
    else
        echo "  - $branch (not found - already deleted)"
    fi
done

# Check for additional migration/temp branches
echo
echo "Additional migration/temp branches found:"
git branch -r | grep -E "origin/(migration|temp-|test-.*old)" | sed 's/^  //' || echo "  (none found)"

echo
TOTAL_TARGETED=$(echo "${OLD_HOTFIXES[@]}" | wc -w)
echo "Total branches targeted for deletion: $TOTAL_TARGETED+"

read -p "Continue with deletion? (y/N): " confirm
if [[ $confirm != [yY] ]]; then
    echo "Aborted."
    exit 0
fi

# Create backup before deletion
echo "Creating backup..."
git show-ref > "hotfix_backup_$(date +%Y%m%d_%H%M%S).txt"

# Delete specific hotfix branches
echo "Deleting specific hotfix branches..."
DELETED=0
for branch in "${OLD_HOTFIXES[@]}"; do
    echo "Attempting to delete: $branch"
    if git push origin --delete "$branch" 2>/dev/null; then
        echo "  ✓ Deleted successfully"
        DELETED=$((DELETED + 1))
    else
        echo "  ✗ Failed to delete (may not exist)"
    fi
done

# Delete migration/temp branches
echo
echo "Deleting migration/temp branches..."
git branch -r | grep -E "origin/(migration|temp-|test-.*old)" | sed 's|^  origin/||' | while read branch; do
    if [[ -n "$branch" ]]; then
        echo "Deleting: $branch"
        if git push origin --delete "$branch" 2>/dev/null; then
            echo "  ✓ Deleted successfully"
        else
            echo "  ✗ Failed to delete"
        fi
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
echo "Branches deleted: $(($INITIAL_COUNT - $FINAL_COUNT))"

echo
echo "Remaining hotfix/temp branches (should be none or current):"
git branch -r | grep -E "origin/(hotfix|migration|temp-|test-|fix-)" | sed 's/^  //' || echo "  (none found - good!)"
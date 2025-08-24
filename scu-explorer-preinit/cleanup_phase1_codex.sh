#!/bin/bash
# Phase 1: HIGH SAFETY - Delete Codex Branches
# These are AI-generated experimental branches safe to delete

set -e

echo "=== SCU BRANCH CLEANUP: PHASE 1 - CODEX BRANCHES ==="
echo "Targeting AI-generated codex/* and *-codex/* branches"
echo

# Check current branch count
INITIAL_COUNT=$(git branch -r | wc -l)
echo "Initial remote branch count: $INITIAL_COUNT"

# Count codex branches
CODEX_COUNT=$(git branch -r | grep -E "origin/(.*-)?codex" | wc -l)
echo "Codex branches to delete: $CODEX_COUNT"
echo

# Show branches to be deleted
echo "Branches to be deleted:"
git branch -r | grep -E "origin/(.*-)?codex" | sed 's/^  //' | head -20
if [ $CODEX_COUNT -gt 20 ]; then
    echo "... and $(($CODEX_COUNT - 20)) more"
fi
echo

read -p "Continue with deletion of $CODEX_COUNT codex branches? (y/N): " confirm
if [[ $confirm != [yY] ]]; then
    echo "Aborted."
    exit 0
fi

# Create backup before deletion
echo "Creating backup..."
git show-ref > "codex_backup_$(date +%Y%m%d_%H%M%S).txt"

# Delete codex branches
echo "Deleting codex branches..."
DELETED=0
git branch -r | grep -E "origin/(.*-)?codex" | sed 's|^  origin/||' | while read branch; do
    if [[ -n "$branch" ]]; then
        echo "Deleting: $branch"
        if git push origin --delete "$branch" 2>/dev/null; then
            echo "  ✓ Deleted successfully"
            DELETED=$((DELETED + 1))
        else
            echo "  ✗ Failed to delete (may already be gone)"
        fi
    fi
done

# Clean up local refs
echo "Cleaning up local refs..."
git remote prune origin

# Final verification
FINAL_COUNT=$(git branch -r | wc -l)
REMAINING_CODEX=$(git branch -r | grep -E "origin/(.*-)?codex" | wc -l)

echo
echo "=== CLEANUP COMPLETE ==="
echo "Initial branches: $INITIAL_COUNT"
echo "Final branches: $FINAL_COUNT"
echo "Branches deleted: $(($INITIAL_COUNT - $FINAL_COUNT))"
echo "Remaining codex branches: $REMAINING_CODEX"

if [ $REMAINING_CODEX -eq 0 ]; then
    echo "✓ All codex branches successfully deleted"
else
    echo "⚠ Some codex branches remain - manual review needed"
    git branch -r | grep -E "origin/(.*-)?codex"
fi
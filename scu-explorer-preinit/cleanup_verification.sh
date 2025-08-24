#!/bin/bash
# Branch Cleanup Verification Script
# Run before and after cleanup to verify safety and results

set -e

echo "=== SCU BRANCH CLEANUP VERIFICATION ==="
echo "Current date: $(date)"
echo

# Function to check core branches
check_core_branches() {
    echo "=== CORE BRANCHES VERIFICATION ==="
    CORE_BRANCHES=("master" "main" "feat/scu-explorer-frontend" "docs-site" "compose-api-add")
    
    for branch in "${CORE_BRANCHES[@]}"; do
        if git show-ref --quiet refs/remotes/origin/$branch; then
            LAST_COMMIT=$(git log -1 --format='%ci %h' origin/$branch 2>/dev/null)
            echo "✓ $branch exists (last: $LAST_COMMIT)"
        else
            echo "✗ $branch MISSING - CRITICAL!"
        fi
    done
    echo
}

# Function to count branches by category
count_branches() {
    echo "=== BRANCH COUNT BY CATEGORY ==="
    
    TOTAL=$(git branch -r | wc -l)
    CODEX=$(git branch -r | grep -E "origin/(.*-)?codex" | wc -l)
    HOTFIX=$(git branch -r | grep -E "origin/(hotfix|migration|temp-|test-|fix-)" | wc -l)
    FEATURE=$(git branch -r | grep -E "origin/feat|origin/feature" | wc -l)
    DOC=$(git branch -r | grep -E "origin/doc" | wc -l)
    
    echo "Total remote branches: $TOTAL"
    echo "Codex branches: $CODEX"
    echo "Hotfix/temp branches: $HOTFIX"
    echo "Feature branches: $FEATURE"
    echo "Documentation branches: $DOC"
    echo
}

# Function to check for active PRs
check_active_prs() {
    echo "=== ACTIVE PULL REQUESTS ==="
    if command -v gh &> /dev/null; then
        gh pr list --state open || echo "No active PRs or gh CLI not authenticated"
    else
        echo "GitHub CLI not installed - manual check required"
    fi
    echo
}

# Function to show recent branch activity
show_recent_activity() {
    echo "=== RECENT BRANCH ACTIVITY (Last 7 days) ==="
    RECENT_DATE=$(date -d '7 days ago' '+%Y-%m-%d')
    
    git for-each-ref --format='%(refname:short) %(committerdate:short)' refs/remotes/origin | \
    while read branch date; do
        if [[ "$date" > "$RECENT_DATE" ]]; then
            echo "📈 $branch ($date)"
        fi
    done | head -10
    echo
}

# Function to check repository size
check_repo_size() {
    echo "=== REPOSITORY SIZE ==="
    if [ -d .git ]; then
        GIT_SIZE=$(du -sh .git | cut -f1)
        TOTAL_SIZE=$(du -sh . | cut -f1)
        echo "Git directory size: $GIT_SIZE"
        echo "Total repository size: $TOTAL_SIZE"
    else
        echo "Not in git repository root"
    fi
    echo
}

# Function to identify branches safe to delete
identify_safe_deletions() {
    echo "=== BRANCHES SAFE TO DELETE ==="
    
    echo "🤖 Codex branches (AI-generated, safe to delete):"
    git branch -r | grep -E "origin/(.*-)?codex" | sed 's/^  /  - /' | head -10
    CODEX_COUNT=$(git branch -r | grep -E "origin/(.*-)?codex" | wc -l)
    if [ $CODEX_COUNT -gt 10 ]; then
        echo "  ... and $(($CODEX_COUNT - 10)) more"
    fi
    
    echo
    echo "🔧 Old hotfix branches (likely safe to delete):"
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
    
    for branch in "${OLD_HOTFIXES[@]}"; do
        if git show-ref --quiet refs/remotes/origin/$branch; then
            echo "  - $branch"
        fi
    done
    echo
}

# Function to create cleanup summary
create_summary() {
    echo "=== CLEANUP SUMMARY ==="
    
    TOTAL=$(git branch -r | wc -l)
    ESTIMATED_SAFE=$(git branch -r | grep -E "origin/(.*-)?codex|origin/(hotfix|migration|temp-|test-|fix-)" | wc -l)
    
    echo "Current total branches: $TOTAL"
    echo "Estimated safe deletions: $ESTIMATED_SAFE"
    echo "Estimated remaining after cleanup: $(($TOTAL - $ESTIMATED_SAFE))"
    echo "Reduction percentage: $((100 * $ESTIMATED_SAFE / $TOTAL))%"
    echo
    
    echo "Cleanup phases recommended:"
    echo "1. Phase 1: Delete codex branches (~37 branches)"
    echo "2. Phase 2: Delete old hotfixes (~20 branches)"  
    echo "3. Phase 3: Review old features (~18 branches)"
    echo "4. Phase 4: Clean documentation (~5 branches)"
    echo
}

# Main execution
echo "Repository: $(pwd)"
echo "Current branch: $(git branch --show-current)"
echo

check_core_branches
count_branches
check_active_prs
show_recent_activity
check_repo_size
identify_safe_deletions
create_summary

echo "=== VERIFICATION COMPLETE ==="
echo "Run cleanup phases in order: phase1 -> phase2 -> phase3"
echo "Always verify core branches remain intact after each phase"
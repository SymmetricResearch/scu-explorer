# Branch Cleanup - Quick Start Guide

## Overview
This repository contains 211 remote branches that need cleanup. The strategy targets ~150 branches for deletion (71% reduction) while preserving all active work.

## Files Created
- `BRANCH_CLEANUP_STRATEGY.md` - Comprehensive analysis and strategy
- `cleanup_verification.sh` - Pre/post cleanup verification
- `cleanup_phase1_codex.sh` - Delete AI-generated branches (HIGH SAFETY)
- `cleanup_phase2_hotfixes.sh` - Delete old hotfixes (HIGH SAFETY)  
- `cleanup_phase3_features.sh` - Delete old features (MEDIUM SAFETY)

## Quick Execution

### Step 1: Initial Verification
```bash
cd /home/carlanthony/Documents/GitHub/scu-research/scu-explorer
./cleanup_verification.sh
```

### Step 2: Phase 1 - Codex Branches (37 branches)
```bash
# HIGH SAFETY - AI-generated experimental code
./cleanup_phase1_codex.sh
```

### Step 3: Phase 2 - Old Hotfixes (20+ branches)
```bash
# HIGH SAFETY - Superseded hotfixes and temporary branches
./cleanup_phase2_hotfixes.sh
```

### Step 4: Phase 3 - Old Features (18+ branches)
```bash
# MEDIUM SAFETY - Review before deletion
./cleanup_phase3_features.sh
```

### Step 5: Final Verification
```bash
./cleanup_verification.sh
```

## Safety Features
- ✅ **Backup creation** before each phase
- ✅ **Branch archiving** for medium-safety deletions
- ✅ **Core branch verification** at each step
- ✅ **Confirmation prompts** before deletion
- ✅ **Recovery instructions** in strategy document

## Expected Results
- **Before**: 211 branches
- **After**: ~60 branches (71% reduction)
- **Preserved**: All active work, recent branches, core infrastructure
- **Deleted**: AI experiments, old hotfixes, completed features

## Recovery
If accidental deletion occurs:
```bash
# Check backup files
ls -la *_backup_*.txt

# Restore from backup (example)
grep "branch_name" feature_backup_*.txt
git push origin <commit_hash>:refs/heads/branch_name
```

## Branch Categories Preserved
1. **Core**: master, main, feat/scu-explorer-frontend, docs-site
2. **Recent**: Any branch with commits in last 30 days
3. **Infrastructure**: CI/CD, monitoring, security gates
4. **Active PRs**: Any branch with open pull requests
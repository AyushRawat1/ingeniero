from __future__ import annotations
from github import Github, GithubException


class GitHubClient:
    def __init__(self, token: str):
        self._gh = Github(token)

    def create_pr(
        self,
        repo_full_name: str,
        head_branch: str,
        base_branch: str,
        title: str,
        body: str,
    ) -> dict:
        repo = self._gh.get_repo(repo_full_name)
        pr = repo.create_pull(
            title=title,
            body=body,
            head=head_branch,
            base=base_branch,
        )
        return {"pr_url": pr.html_url, "pr_number": pr.number}

    def get_pr_diff(self, repo_full_name: str, pr_number: int) -> str:
        repo = self._gh.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        files = pr.get_files()
        diff_parts = []
        for f in files:
            diff_parts.append(f"--- a/{f.filename}\n+++ b/{f.filename}")
            if f.patch:
                diff_parts.append(f.patch)
        return "\n".join(diff_parts)

    def merge_pr(self, repo_full_name: str, pr_number: int) -> None:
        repo = self._gh.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        pr.merge(merge_method="squash")

    def close_pr(self, repo_full_name: str, pr_number: int) -> None:
        repo = self._gh.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        pr.edit(state="closed")

    def add_pr_comment(self, repo_full_name: str, pr_number: int, body: str) -> None:
        repo = self._gh.get_repo(repo_full_name)
        pr = repo.get_pull(pr_number)
        pr.create_issue_comment(body)

    def list_repos(self, username: str) -> list[dict]:
        user = self._gh.get_user(username)
        repos = []
        for repo in user.get_repos(type="all", sort="updated"):
            repos.append({
                "full_name": repo.full_name,
                "description": repo.description or "",
                "default_branch": repo.default_branch,
                "private": repo.private,
                "clone_url": repo.clone_url,
                "html_url": repo.html_url,
            })
        return repos

    def get_repo(self, repo_full_name: str) -> dict:
        repo = self._gh.get_repo(repo_full_name)
        return {
            "full_name": repo.full_name,
            "description": repo.description or "",
            "default_branch": repo.default_branch,
            "private": repo.private,
            "clone_url": repo.clone_url,
            "html_url": repo.html_url,
        }

    def get_authenticated_user(self) -> dict:
        user = self._gh.get_user()
        return {
            "id": str(user.id),
            "login": user.login,
            "email": user.email,
            "avatar_url": user.avatar_url,
        }

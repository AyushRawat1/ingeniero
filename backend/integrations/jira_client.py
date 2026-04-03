from __future__ import annotations
from jira import JIRA, JIRAError


class JiraClient:
    def __init__(self, url: str, email: str, token: str):
        self._jira = JIRA(server=url, basic_auth=(email, token))
        self._url = url

    def get_ticket(self, ticket_id: str) -> dict:
        issue = self._jira.issue(ticket_id)
        return {
            "id": issue.id,
            "key": issue.key,
            "summary": issue.fields.summary,
            "description": issue.fields.description or "",
            "status": issue.fields.status.name,
            "assignee": getattr(issue.fields.assignee, "emailAddress", None),
            "url": f"{self._url}/browse/{issue.key}",
        }

    def add_comment(self, ticket_id: str, comment: str) -> None:
        self._jira.add_comment(ticket_id, comment)

    def get_tickets_assigned_to(self, assignee_email: str) -> list[dict]:
        jql = f'assignee = "{assignee_email}" AND statusCategory != Done ORDER BY updated DESC'
        issues = self._jira.search_issues(jql, maxResults=50)
        return [
            {
                "id": i.id,
                "key": i.key,
                "summary": i.fields.summary,
                "description": i.fields.description or "",
                "status": i.fields.status.name,
                "url": f"{self._url}/browse/{i.key}",
            }
            for i in issues
        ]

    def transition_to_in_progress(self, ticket_id: str) -> None:
        self._transition(ticket_id, ["In Progress", "In Development", "Doing"])

    def transition_to_in_review(self, ticket_id: str) -> None:
        self._transition(ticket_id, ["In Review", "Code Review", "Review"])

    def transition_to_done(self, ticket_id: str) -> None:
        self._transition(ticket_id, ["Done", "Closed", "Resolved"])

    def _transition(self, ticket_id: str, target_names: list[str]) -> None:
        transitions = self._jira.transitions(ticket_id)
        for t in transitions:
            if t["name"] in target_names:
                self._jira.transition_issue(ticket_id, t["id"])
                return
        # Silently skip if transition not available (different workflow)

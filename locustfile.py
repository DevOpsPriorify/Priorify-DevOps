
from locust import HttpUser, task, between


class PriorifyUser(HttpUser):
    wait_time = between(1, 3)

    @task
    def get_feedback_keywords(self):
        self.client.get(
            "/api/feedback/keywords",
            name="GET /api/feedback/keywords"
        )

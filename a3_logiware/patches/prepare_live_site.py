from a3_logiware.setup import go_live, grant_permissions


def execute():
	"""Settings, permissions and starter lists on sites installed before the app set these up itself."""
	grant_permissions()
	go_live()

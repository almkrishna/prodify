import logging


def configure_logging() -> None:
    """Give application loggers a handler; uvicorn only configures its own."""
    root = logging.getLogger("app")
    if root.handlers:
        return
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("%(levelname)s:     %(name)s: %(message)s"))
    root.addHandler(handler)
    root.setLevel(logging.INFO)
    # Propagate so test tooling can capture records; the root logger has no handler of its own.


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)

"""The same login, origin, cache and size policies apply to all study endpoints."""

from __future__ import annotations

from flask import Blueprint, Response, jsonify, request

from . import db, following, plans, references, review, study

api = Blueprint("workspace", __name__, url_prefix="/api")


def payload():
    value = request.get_json()
    if not isinstance(value, dict):
        raise ValueError("参数无效")
    return value


@api.get("/desk")
def desk():
    with db.session() as conn:
        return jsonify(study.desk(conn))


@api.get("/plans")
def plans_index():
    with db.session() as conn:
        return jsonify(**plans.page(conn, request.args), goal=study.goal(conn))


@api.post("/plans")
@api.route("/plans/<key>", methods=["PATCH", "DELETE"])
def update_plan(key=None):
    with db.session() as conn:
        return jsonify(plans.save(conn, request.method, key, payload()))


@api.errorhandler(plans.PlanConflict)
def stale_plan(_):
    return jsonify(
        code="plan_conflict", error="另一台设备更新过这个计划，请重新打开后再修改"
    ), 409


@api.post("/imports")
def import_references():
    with db.session() as conn:
        return jsonify(references.batch(conn, payload()))


@api.delete("/imports/<key>")
def delete_reference(key):
    with db.session() as conn:
        return jsonify(deleted=references.remove(conn, key))


@api.patch("/goal")
def update_goal():
    with db.session() as conn:
        return jsonify(study.set_goal(conn, payload().get("goal")))


@api.get("/following")
def following_page():
    with db.session() as conn:
        return jsonify(following.inbox(conn, request.args))


@api.post("/following")
def follow():
    with db.session() as conn:
        return jsonify(following.create(conn, payload()))


@api.delete("/following/<key>")
def unfollow(key):
    with db.session() as conn:
        return jsonify(deleted=following.remove(conn, key))


@api.post("/following/ack")
def mark_seen():
    data = payload()
    with db.session() as conn:
        return jsonify(following.acknowledge(conn, data.get("ids"), data.get("until")))


@api.route("/comparison", methods=["GET", "PATCH"])
def compare():
    with db.session() as conn:
        if request.method == "GET":
            return jsonify(items=study.comparison(conn))
        data = payload()
        return jsonify(study.compare(conn, data.get("id"), data.get("selected")))


@api.get("/review")
def review_page():
    with db.session() as conn:
        return jsonify(review.page(conn, request.args))


@api.post("/cards")
@api.route("/cards/<key>", methods=["PATCH", "DELETE"])
def cards(key=None):
    with db.session() as conn:
        return jsonify(review.change(conn, key, payload(), request.method))


@api.post("/cards/<key>/review")
def answer(key):
    with db.session() as conn:
        return jsonify(review.grade(conn, key, payload()))


@api.route("/history/<item>", methods=["GET", "DELETE"])
def note_history(item):
    with db.session() as conn:
        if request.method == "DELETE":
            conn.execute(
                "DELETE FROM revisions WHERE account=reader_id() AND item_id=?", (item,)
            )
        rows = conn.execute(
            """SELECT note,revision,replaced FROM revisions
                 WHERE account=reader_id() AND item_id=? ORDER BY revision DESC""",
            (item,),
        )
        return jsonify(history=[dict(row) for row in rows])


@api.get("/notebook.md")
def notebook():
    with db.session() as conn:
        result = study.export_view(conn, request.args)
        return Response(
            result,
            mimetype="text/markdown",
            headers={"Content-Disposition": 'attachment; filename="AIInfraSafety-notes.md"'},
        )

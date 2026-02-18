from bson import ObjectId


def _serialize(value):
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, list):
        return [_serialize(item) for item in value]
    if isinstance(value, dict):
        return {key: _serialize(item) for key, item in value.items()}
    return value


def serialize_document(document: dict) -> dict:
    data = dict(document)
    mongo_id = data.pop("_id", None)
    data = _serialize(data)
    if mongo_id is not None:
        data["id"] = str(mongo_id)
    return data

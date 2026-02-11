{
  "name": "UserNotes",
  "type": "object",
  "properties": {
    "lesson_id": {
      "type": "string",
      "description": "ID of the lesson these notes belong to"
    },
    "user_email": {
      "type": "string",
      "description": "Email of the user who wrote the notes"
    },
    "notes_content": {
      "type": "string",
      "description": "Rich text notes content"
    },
    "is_private": {
      "type": "boolean",
      "default": true,
      "description": "Whether notes are private to the user"
    }
  },
  "required": [
    "lesson_id",
    "user_email"
  ],
  "rls": {
    "read": {
      "$or": [
        {
          "user_email": "{{user.email}}"
        },
        {
          "user_condition": {
            "role": "admin"
          }
        }
      ]
    },
    "write": {
      "$or": [
        {
          "user_email": "{{user.email}}"
        },
        {
          "user_condition": {
            "role": "admin"
          }
        }
      ]
    }
  }
}
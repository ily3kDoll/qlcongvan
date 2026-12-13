export const IPC_CHANNELS = {
  DATABASE: {
    GET_STORAGE: 'db:get-storage-path',
    SELECT_STORAGE: 'db:select-storage-dir',
    EXPORT_DATA: 'db:export-data',
    IMPORT_DATA: 'db:import-data'
  },
  CONFIDENTIALITY_LEVELS: {
    GET_ALL: 'confidentiality_levels:get-all',
    GET_ONE: 'confidentiality_levels:get-one',
    CREATE: 'confidentiality_levels:create',
    UPDATE: 'confidentiality_levels:update',
    DELETE_ONE: 'confidentiality_levels:delete-one',
    DELETE_MANY: 'confidentiality_levels:delete-many'
  },
  DELIVERY_METHODS: {
    GET_ALL: 'delivery_methods:get-all',
    GET_ONE: 'delivery_methods:get-one',
    CREATE: 'delivery_methods:create',
    UPDATE: 'delivery_methods:update',
    DELETE_ONE: 'delivery_methods:delete-one',
    DELETE_MANY: 'delivery_methods:delete-many'
  },
  DEPARTMENTS: {
    GET_ALL: 'departments:get-all',
    GET_ONE: 'departments:get-one',
    CREATE: 'departments:create',
    UPDATE: 'departments:update',
    DELETE_ONE: 'departments:delete-one',
    DELETE_MANY: 'departments:delete-many'
  },
  PARTNERS: {
    GET_ALL: 'partners:get-all',
    GET_ONE: 'partners:get-one',
    CREATE: 'partners:create',
    UPDATE: 'partners:update',
    DELETE_ONE: 'partners:delete-one',
    DELETE_MANY: 'partners:delete-many'
  },
  REQUIREMENTS: {
    GET_ALL: 'requirements:get-all',
    GET_ONE: 'requirements:get-one',
    CREATE: 'requirements:create',
    UPDATE: 'requirements:update',
    DELETE_ONE: 'requirements:delete-one',
    DELETE_MANY: 'requirements:delete-many'
  },
  PEOPLE: {
    GET_ALL: 'people:get-all',
    GET_ONE: 'people:get-one',
    CREATE: 'people:create',
    UPDATE: 'people:update',
    DELETE_ONE: 'people:delete-one',
    DELETE_MANY: 'people:delete-many'
  },
  DOCUMENT_TYPES: {
    GET_ALL: 'document_types:get-all',
    GET_ONE: 'document_types:get-one',
    CREATE: 'document_types:create',
    UPDATE: 'document_types:update',
    DELETE_ONE: 'document_types:delete-one',
    DELETE_MANY: 'document_types:delete-many'
  },
  URGENCY_LEVELS: {
    GET_ALL: 'urgency_levels:get-all',
    GET_ONE: 'urgency_levels:get-one',
    CREATE: 'urgency_levels:create',
    UPDATE: 'urgency_levels:update',
    DELETE_ONE: 'urgency_levels:delete-one',
    DELETE_MANY: 'urgency_levels:delete-many'
  },
  INCOMING_DOCUMENTS: {
    GET_ALL: 'incoming_documents:get-all',
    GET_ONE: 'incoming_documents:get-one',
    CREATE: 'incoming_documents:create',
    UPDATE: 'incoming_documents:update',
    DELETE_ONE: 'incoming_documents:delete-one',
    DELETE_MANY: 'incoming_documents:delete-many'
  },
  OUTGOING_DOCUMENTS: {
    GET_ALL: 'outgoing_documents:get-all',
    GET_ONE: 'outgoing_documents:get-one',
    CREATE: 'outgoing_documents:create',
    UPDATE: 'outgoing_documents:update',
    DELETE_ONE: 'outgoing_documents:delete-one',
    DELETE_MANY: 'outgoing_documents:delete-many'
  },
  DOCUMENT_ASSIGNMENTS: {
    GET_ALL: 'document_assignments:get-all',
    GET_ONE: 'document_assignments:get-one',
    CREATE: 'document_assignments:create',
    UPDATE: 'document_assignments:update',
    DELETE_ONE: 'document_assignments:delete-one',
    DELETE_MANY: 'document_assignments:delete-many'
  },
  STATISTICS: {
    GET_OVERVIEW: 'statistics:get-overview'
  }
}

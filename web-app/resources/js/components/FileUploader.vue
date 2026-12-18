<template>
  <div class="card">
    <div class="card-header">
        <button class="btn btn-primary btn-sm float-right" v-on:click="closeModal">X</button>
        <h2>Upload your signed contract</h2>
    </div>
    <div class="card-body card-body-custom">
      <div v-if="errorMessages.length" class="alert alert-danger">
          <ul >
            <li v-for="(message, index) in errorMessages" :key="index">{{message }}</li>
          </ul>
        </div>
      
      <div class="file-upload-div">
        <div class="upload">
          <ul v-if="files.length">
            <li v-for="file in files" :key="file.id">
              <span>{{file.name}}</span> -
              <span>{{formatBytes(file.size)}}</span> -
              <span v-if="file.error" class="text-danger">{{uploadErrorMessage(file)}}</span>
              <span v-else-if="file.success" class="text-primary">success</span>
              <span v-else-if="file.active" class="text-danger">active</span>
              <span v-else></span>
            </li>
          </ul>
          <ul v-else>
            <table class="table-spacing">
              <tr>
                <td colspan="7">
                  <div class="text-center p-5 drop-area">
                    <h4>Drag and drop here<br/>or</h4>
                    <label for="file" class="btn btn-primary">Browse</label>
                  </div>
                </td>
                </tr>
              <tr>
                <td>
                  <div class="mt-n4 pt-2 pl-2">
                    Accepted file formats: <br/>
                    <ul>
                      <li>pdf</li>
                      <li>jpeg</li>
                      <li>png</li>
                    </ul>
                    <br/>
                    Max file size: {{maxFileSizeMb}}MB
                  </div>
                </td>
              </tr>
          </table>
          </ul>

          <div v-show="$refs.upload && $refs.upload.dropActive" class="drop-active">
            <h3>Drop files to upload</h3>
          </div>

          <div class="file-upload-btn-group">
            <file-upload
              v-show="false"
              class="btn btn-primary"
              :post-action="getUploadPostUrl"
              :headers="uploadHeaders()"
              :multiple="true"
              :drop="true"
              :drop-directory="false"
              :accept="acceptedMimeTypes.join(',')"
              :size="maxFileSizeBytes"
              v-model="files"
              @input-filter="inputFilter"
              ref="upload">
              <i class="fa fa-plus"></i>
              Select files
            </file-upload>
            <div class="btn-group-box" v-if="$refs.upload && $refs.upload.uploaded && uploadCompleted()">
              <span class="text-success">All file(s) have been uploaded.</span>
              <button type="button" class="btn btn-outline-primary ml-4 mr-3" v-on:click="closeModal">
                Close
              </button>
            </div>
            <div class="btn-group-box" v-else>
              <button type="button" class="btn btn-success mr-3" v-if="files.length&&(!$refs.upload || !$refs.upload.active)" @click.prevent="startUpload">
                <i class="fa fa-arrow-up" aria-hidden="true"></i>
                Upload
              </button>
              <button type="button" class="btn btn-warning mr-3"  v-else-if="files.length&&$refs.upload.active" >
                <i class="fa fa-stop" aria-hidden="true"></i>
                Uploading...
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="card-footer">
    </div>
  </div>
</template>

<script>
import FileUpload from 'vue-upload-component'
import { formatBytes } from '../util'

// The server enforces the same limits in FileUploadController
const MAX_FILE_SIZE_MB = 3;
const ACCEPTED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const TOO_LARGE_MESSAGE = 'File exceeds the ' + MAX_FILE_SIZE_MB + ' MB limit.';
const WRONG_TYPE_MESSAGE = 'Only PDF, PNG or JPEG files are accepted.';
export default {
  name: "FileUploader",
  components: {
    FileUpload,
  },
  props: {
    assignmentID: {
      type: String,
      required: true
    },
  },
  mounted() {
    this.selectedAssignmentId = this.assignmentID;
  },
  watch: {
    assignmentID(newValue) {
        this.selectedAssignmentId = newValue;
    },
  },
  data() {
    return {
      files: [],
      selectedAssignmentId: null,
      errorMessages: [],
      filteringSelection: false,
      maxFileSizeMb: MAX_FILE_SIZE_MB,
      maxFileSizeBytes: MAX_FILE_SIZE_MB * 1024 * 1024,
      acceptedMimeTypes: ACCEPTED_MIME_TYPES,
    }
  },
  computed: {
    getUploadPostUrl() {
      return 'api/' + this.selectedAssignmentId + '/fileupload';
    }
  },
  methods: {
    formatBytes,
    closeModal() {
        this.$modal.hide('file_upload_form');
    },
    // the upload component does not go through axios, so send the login token here
    // and ask for JSON so validation errors come back as a readable message
    uploadHeaders() {
      return {
        Authorization: 'Bearer ' + this.$keycloak.token,
        Accept: 'application/json'
      };
    },
    // $keycloak is not reactive and files keep the headers they were added with,
    // so refresh the token and apply it to every queued file before uploading
    async startUpload() {
      try {
        await this.$keycloak.updateToken(30);
      } catch (error) {
        this.$keycloak.login();
        return;
      }
      const headers = this.uploadHeaders();
      this.files.filter(file => !file.success).forEach(file => {
        this.$refs.upload.update(file, { headers });
      });
      this.$refs.upload.active = true;
    },
    // Runs for both browsing and drag and drop, before a file is added to the list
    inputFilter(newFile, oldFile, prevent) {
      if (!newFile || oldFile) {
        return;
      }
      // The filter runs once per file in the same tick, so clear only at the start of a new selection
      if (!this.filteringSelection) {
        this.filteringSelection = true;
        this.errorMessages = [];
        this.$nextTick(() => { this.filteringSelection = false; });
      }
      if (newFile.size > this.maxFileSizeBytes) {
        this.errorMessages.push(newFile.name + ': ' + TOO_LARGE_MESSAGE);
        return prevent();
      }
      if (newFile.type && !this.acceptedMimeTypes.includes(newFile.type)) {
        this.errorMessages.push(newFile.name + ': ' + WRONG_TYPE_MESSAGE);
        return prevent();
      }
    },
    uploadErrorMessage(file) {
      const response = file.response || {};
      const serverMessage = (response.errors && response.errors.file && response.errors.file[0])
        || response.message;
      switch (file.error) {
        case 'size':
          return TOO_LARGE_MESSAGE;
        case 'extension':
          return WRONG_TYPE_MESSAGE;
        case 'timeout':
        case 'network':
        case 'abort':
          return 'Upload interrupted, please try again.';
        default:
          return serverMessage || 'Upload failed, please try again.';
      }
    },
    uploadCompleted() {
      if (this.files.length === 0) {
        return false;
      }
      return this.files.filter(f => !f.success).length === 0;
    }
  }
}
</script>

<style scoped>

.file-upload-div label.btn {
  margin-bottom: 0;
  margin-right: 1rem;
}
.file-upload-div .drop-active {
  top: 0;
  bottom: 0;
  right: 0;
  left: 0;
  position: fixed;
  z-index: 9999;
  opacity: .6;
  text-align: center;
  background: #000;
}
.file-upload-div .drop-active h3 {
  margin: -.5em 0 0;
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  -webkit-transform: translateY(-50%);
  -ms-transform: translateY(-50%);
  transform: translateY(-50%);
  font-size: 40px;
  color: #fff;
  padding: 0;
}

.upload {
  padding-top: 10px;
}

.drop-area {
  border: 1px blue dotted;
}

.file-upload-btn-group {
  display: flex;
  justify-content: flex-end;
}
.table-spacing {
  border-spacing: 0 20px;
  border-collapse: separate !important;
}
.card-body-custom {
  flex: 1 1 auto;
   padding: 0rem;
}
</style>

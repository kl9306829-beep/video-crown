const tabs = document.querySelectorAll('.tab');
const prompt = document.querySelector('#prompt');
const previewText = document.querySelector('#previewText');
const modeLabel = document.querySelector('#modeLabel');
let mode = 'text';
tabs.forEach((tab) => tab.addEventListener('click', () => {
  tabs.forEach((item) => item.classList.remove('active'));
  tab.classList.add('active');
  mode = tab.dataset.mode;
  modeLabel.textContent = mode === 'text' ? 'TEXT TO VIDEO' : 'IMAGE TO VIDEO';
  prompt.placeholder = mode === 'text' ? 'Describe the scene you want to create...' : 'Describe how your uploaded image should move...';
}));
prompt.addEventListener('input', () => {
  previewText.textContent = prompt.value.trim() || 'Your scene description will appear here as you write.';
});
document.querySelector('#createButton').addEventListener('click', () => {
  const message = mode === 'text' ? 'Text-to-video interface is ready. Connect an AI generation provider to render videos.' : 'Image-to-video interface is ready. Image upload and provider integration are the next backend steps.';
  document.querySelector('#notice').textContent = message;
});
document.querySelector('#uploadImage').addEventListener('change', (event) => {
  const file = event.target.files && event.target.files[0];
  if (file) document.querySelector('#notice').textContent = 'Selected image: ' + file.name + '. Secure upload storage will be connected with the backend.';
});
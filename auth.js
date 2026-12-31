// Frontend prototype only. No account is created and no credentials are sent anywhere.
function showPrototypeMessage(event){event.preventDefault();const box=document.getElementById('prototypeMessage');if(box){box.style.display='block';box.textContent='This is the account interface preview. Registration, email verification and login will be connected after the secure backend is built.';}}

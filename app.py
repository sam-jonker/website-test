import os

from flask import Flask, send_from_directory

app = Flask(__name__, static_folder='assets')


@app.get('/')
@app.get('/index.html')
def about():
    return send_from_directory(app.root_path, 'index.html')


@app.get('/projects')
@app.get('/projects.html')
def projects():
    return send_from_directory(app.root_path, 'projects.html')


@app.get('/experience')
@app.get('/experience.html')
def experience():
    return send_from_directory(app.root_path, 'experience.html')


@app.get('/scrapbook')
@app.get('/scrapbook.html')
def scrapbook():
    return send_from_directory(app.root_path, 'scrapbook.html')


@app.get('/<any("style.css","script.js"):filename>')
def site_file(filename):
    return send_from_directory(app.root_path, filename)


@app.get('/download-resume')
@app.get('/downloads/<path:filename>')
def download(filename='Sam_Jonker_Resume.pdf'):
    return send_from_directory('downloads', filename, as_attachment=True)


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 5001)))

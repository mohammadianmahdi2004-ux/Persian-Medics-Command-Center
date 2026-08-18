import os

with open('src/components/CommentAdminView.tsx', 'r') as f:
    code = f.read()

bad_ending = """        </div>
      )}
        </div>
      )}
        </div>
      )}
        </div>
      )}"""
good_ending = """        </div>
      )}"""

code = code.replace(bad_ending, good_ending)
code = code.replace("        </div>\n      )}\n        </div>\n      )}", good_ending)

with open('src/components/CommentAdminView.tsx', 'w') as f:
    f.write(code)

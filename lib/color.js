const chalk = require('chalk')

const color = (text, color) => {
    return !color ? chalk.green(text) : chalk.keyword(color)(text)
}

const bgcolor = (text, bgcolor) => {
    return !bgcolor ? chalk.green(text) : chalk.bgKeyword(bgcolor)(text)
}

const mycolor = [
    'cyan', 'magenta', 'red', 'green', 'yellow', 'blue', 'white', 'black'
]

module.exports = {
    color,
    bgcolor,
    mycolor
}
